package accounts

import (
	"context"
	"errors"
	"time"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

// groupRepository đọc và ghi không gian (nhóm).
type groupRepository interface {
	ListFor(ctx context.Context, q platform.Querier, user string) ([]map[string]any, error)
	Overview(ctx context.Context, q platform.Querier, sid string) (groupOverview, error)
	RecentActivity(ctx context.Context, q platform.Querier, sid string) ([]map[string]any, error)
	Lock(ctx context.Context, tx pgx.Tx, sid string) error
	Kind(ctx context.Context, tx pgx.Tx, sid string) (SpaceKind, error)
	Profile(ctx context.Context, tx pgx.Tx, sid string) (groupProfile, error)
	OverwrittenFields(ctx context.Context, tx pgx.Tx, sid string, base, current int64, patch, state map[string]any) ([]string, error)
	CreateFamily(ctx context.Context, tx pgx.Tx, sid, name, leader string) error
	UpdateProfile(ctx context.Context, tx pgx.Tx, sid, name string, avatar *string) (int64, error)
	Dissolve(ctx context.Context, tx pgx.Tx, sid string, at time.Time) error
}

// memberRepository đọc và ghi thành viên của nhóm.
type memberRepository interface {
	List(ctx context.Context, q platform.Querier, sid string) ([]map[string]any, error)
	Count(ctx context.Context, tx pgx.Tx, sid string) (int, error)
	LockUser(ctx context.Context, tx pgx.Tx, user string) error
	LockActiveUser(ctx context.Context, tx pgx.Tx, user string) error
	HasFamily(ctx context.Context, tx pgx.Tx, user string) (bool, error)
	FamilyOf(ctx context.Context, tx pgx.Tx, user string) (familyMembership, error)
	PersonalSpace(ctx context.Context, tx pgx.Tx, user string) (string, error)
	Leader(ctx context.Context, tx pgx.Tx, sid string) (id, name string, err error)
	Add(ctx context.Context, tx pgx.Tx, sid, user string, at time.Time) (time.Time, error)
	Remove(ctx context.Context, tx pgx.Tx, sid, user string) error
	RemoveOrdinary(ctx context.Context, tx pgx.Tx, sid, user string) (bool, error)
	SetRole(ctx context.Context, tx pgx.Tx, sid, user string, role MemberRole) error
}

// inviteRepository đọc và ghi mã mời, kể cả số lần nhập mã.
type inviteRepository interface {
	Current(ctx context.Context, tx pgx.Tx, sid string) (invite, bool, error)
	Create(ctx context.Context, tx pgx.Tx, sid, user string, code invite) error
	RevokeActive(ctx context.Context, tx pgx.Tx, sid string, at time.Time) error
	SpaceOf(ctx context.Context, tx pgx.Tx, code string) (string, bool, error)
	FindUsable(ctx context.Context, tx pgx.Tx, code string, now time.Time) (spaceName string, members int, found bool, err error)
	LimitWait(ctx context.Context, tx pgx.Tx) error
	CountAttempt(ctx context.Context, tx pgx.Tx, user string, now time.Time) (int, error)
}

type groupOverview struct {
	Name            string
	Kind            SpaceKind
	ChangeSeq       int64
	Version         int64
	Members, Recent []map[string]any
}

type groupProfile struct {
	Name    string
	Avatar  *string
	Version int64
}

// familyMembership là nhóm gia đình hiện tại của một người; SpaceID rỗng nếu chưa có.
type familyMembership struct {
	SpaceID  string
	Role     MemberRole
	JoinedAt time.Time
}

type invite struct {
	Code      string
	ExpiresAt time.Time
}

type pgGroupRepository struct{}

func (pgGroupRepository) ListFor(ctx context.Context, q platform.Querier, user string) ([]map[string]any, error) {
	return queryMaps(ctx, q, `SELECT s.id::text,s.kind,s.name,m.role,s.change_seq AS "changeSeq",s.version,s.avatar_object_id::text AS "avatarObjectId" FROM household.spaces s JOIN household.space_members m ON m.space_id=s.id WHERE m.user_id=$1 AND s.dissolved_at IS NULL ORDER BY s.kind,s.id`, user)
}

func (pgGroupRepository) Overview(ctx context.Context, q platform.Querier, sid string) (groupOverview, error) {
	var out groupOverview
	err := q.QueryRow(ctx, "SELECT name,kind,change_seq,version FROM household.spaces WHERE id=$1 AND dissolved_at IS NULL", sid).Scan(&out.Name, &out.Kind, &out.ChangeSeq, &out.Version)
	return out, err
}

func (pgGroupRepository) RecentActivity(ctx context.Context, q platform.Querier, sid string) ([]map[string]any, error) {
	return queryMaps(ctx, q, `SELECT a.seq,a.kind,a.entity_id AS "entityId",a.actor_id::text AS "actorId",u.full_name AS "actorName",a.payload,a.created_at AS "createdAt" FROM platform.activities a LEFT JOIN identity.users u ON u.id=a.actor_id WHERE a.space_id=$1 ORDER BY a.seq DESC LIMIT 20`, sid)
}

// Lock tuần tự hóa các thao tác trên cùng một nhóm tới hết giao dịch.
func (pgGroupRepository) Lock(ctx context.Context, tx pgx.Tx, sid string) error {
	_, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtext($1))", sid)
	return err
}

func (pgGroupRepository) Kind(ctx context.Context, tx pgx.Tx, sid string) (SpaceKind, error) {
	var kind SpaceKind
	err := tx.QueryRow(ctx, "SELECT kind FROM household.spaces WHERE id=$1 AND dissolved_at IS NULL", sid).Scan(&kind)
	return kind, err
}

func (pgGroupRepository) Profile(ctx context.Context, tx pgx.Tx, sid string) (groupProfile, error) {
	var out groupProfile
	err := tx.QueryRow(ctx, "SELECT name,avatar_object_id::text,version FROM household.spaces WHERE id=$1", sid).Scan(&out.Name, &out.Avatar, &out.Version)
	return out, err
}

func (pgGroupRepository) OverwrittenFields(ctx context.Context, tx pgx.Tx, sid string, base, current int64, patch, state map[string]any) ([]string, error) {
	return overwrittenFields(ctx, tx, "household.spaces", sid, base, current, patch, state)
}

func (pgGroupRepository) CreateFamily(ctx context.Context, tx pgx.Tx, sid, name, leader string) error {
	if _, err := tx.Exec(ctx, "INSERT INTO household.spaces(id,kind,name,created_by) VALUES($1,'family',$2,$3)", sid, name, leader); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, "INSERT INTO household.space_members(space_id,user_id,role,space_kind) VALUES($1,$2,'leader','family')", sid, leader)
	return err
}

func (pgGroupRepository) UpdateProfile(ctx context.Context, tx pgx.Tx, sid, name string, avatar *string) (int64, error) {
	var version int64
	err := tx.QueryRow(ctx, "UPDATE household.spaces SET name=$2,avatar_object_id=$3,version=version+1 WHERE id=$1 RETURNING version", sid, name, avatar).Scan(&version)
	return version, err
}

func (pgGroupRepository) Dissolve(ctx context.Context, tx pgx.Tx, sid string, at time.Time) error {
	_, err := tx.Exec(ctx, "UPDATE household.spaces SET dissolved_at=$2 WHERE id=$1", sid, at)
	return err
}

type pgMemberRepository struct{}

func (pgMemberRepository) List(ctx context.Context, q platform.Querier, sid string) ([]map[string]any, error) {
	return queryMaps(ctx, q, `SELECT m.user_id::text AS "userId",m.role,u.full_name AS "fullName",u.avatar_object_id::text AS "avatarObjectId" FROM household.space_members m JOIN identity.users u ON u.id=m.user_id WHERE m.space_id=$1 ORDER BY m.role='leader' DESC,m.joined_at,m.user_id`, sid)
}

func (pgMemberRepository) Count(ctx context.Context, tx pgx.Tx, sid string) (int, error) {
	var count int
	err := tx.QueryRow(ctx, "SELECT count(*) FROM household.space_members WHERE space_id=$1", sid).Scan(&count)
	return count, err
}

func (pgMemberRepository) LockUser(ctx context.Context, tx pgx.Tx, user string) error {
	var id string
	return tx.QueryRow(ctx, "SELECT id::text FROM identity.users WHERE id=$1 AND deleted_at IS NULL FOR UPDATE", user).Scan(&id)
}

func (pgMemberRepository) LockActiveUser(ctx context.Context, tx pgx.Tx, user string) error {
	var id string
	return tx.QueryRow(ctx, "SELECT id::text FROM identity.users WHERE id=$1 AND status='active' AND deleted_at IS NULL FOR UPDATE", user).Scan(&id)
}

func (pgMemberRepository) HasFamily(ctx context.Context, tx pgx.Tx, user string) (bool, error) {
	var exists bool
	err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM household.space_members WHERE user_id=$1 AND space_kind='family')", user).Scan(&exists)
	return exists, err
}

func (pgMemberRepository) FamilyOf(ctx context.Context, tx pgx.Tx, user string) (familyMembership, error) {
	var out familyMembership
	err := tx.QueryRow(ctx, "SELECT space_id::text,role,joined_at FROM household.space_members WHERE user_id=$1 AND space_kind='family'", user).Scan(&out.SpaceID, &out.Role, &out.JoinedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return familyMembership{}, nil
	}
	return out, err
}

func (pgMemberRepository) PersonalSpace(ctx context.Context, tx pgx.Tx, user string) (string, error) {
	var sid string
	err := tx.QueryRow(ctx, "SELECT space_id::text FROM household.space_members WHERE user_id=$1 AND space_kind='personal'", user).Scan(&sid)
	return sid, err
}

func (pgMemberRepository) Leader(ctx context.Context, tx pgx.Tx, sid string) (id, name string, err error) {
	err = tx.QueryRow(ctx, "SELECT m.user_id::text,u.full_name FROM household.space_members m JOIN identity.users u ON u.id=m.user_id WHERE m.space_id=$1 AND m.role='leader'", sid).Scan(&id, &name)
	return id, name, err
}

func (pgMemberRepository) Add(ctx context.Context, tx pgx.Tx, sid, user string, at time.Time) (time.Time, error) {
	var joined time.Time
	err := tx.QueryRow(ctx, "INSERT INTO household.space_members(space_id,user_id,role,space_kind,joined_at) VALUES($1,$2,'member','family',$3) RETURNING joined_at", sid, user, at).Scan(&joined)
	return joined, err
}

func (pgMemberRepository) Remove(ctx context.Context, tx pgx.Tx, sid, user string) error {
	_, err := tx.Exec(ctx, "DELETE FROM household.space_members WHERE space_id=$1 AND user_id=$2", sid, user)
	return err
}

// RemoveOrdinary không bao giờ xóa trưởng nhóm; trả về false nếu không có ai bị xóa.
func (pgMemberRepository) RemoveOrdinary(ctx context.Context, tx pgx.Tx, sid, user string) (bool, error) {
	tag, err := tx.Exec(ctx, "DELETE FROM household.space_members WHERE space_id=$1 AND user_id=$2 AND role='member'", sid, user)
	return err == nil && tag.RowsAffected() > 0, err
}

func (pgMemberRepository) SetRole(ctx context.Context, tx pgx.Tx, sid, user string, role MemberRole) error {
	_, err := tx.Exec(ctx, "UPDATE household.space_members SET role=$3 WHERE space_id=$1 AND user_id=$2", sid, user, string(role))
	return err
}

type pgInviteRepository struct{}

func (pgInviteRepository) Current(ctx context.Context, tx pgx.Tx, sid string) (invite, bool, error) {
	var out invite
	err := tx.QueryRow(ctx, "SELECT code,expires_at FROM household.invite_codes WHERE space_id=$1 AND revoked_at IS NULL", sid).Scan(&out.Code, &out.ExpiresAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return invite{}, false, nil
	}
	return out, err == nil, err
}

func (pgInviteRepository) Create(ctx context.Context, tx pgx.Tx, sid, user string, code invite) error {
	_, err := tx.Exec(ctx, "INSERT INTO household.invite_codes(id,space_id,code,created_by,expires_at) VALUES($1,$2,$3,$4,$5)", platform.ID(), sid, code.Code, user, code.ExpiresAt)
	return err
}

func (pgInviteRepository) RevokeActive(ctx context.Context, tx pgx.Tx, sid string, at time.Time) error {
	_, err := tx.Exec(ctx, "UPDATE household.invite_codes SET revoked_at=$2 WHERE space_id=$1 AND revoked_at IS NULL", sid, at)
	return err
}

// SpaceOf tìm nhóm của mã kể cả khi mã đã thu hồi, để khóa nhóm trước khi kiểm tra lại.
func (pgInviteRepository) SpaceOf(ctx context.Context, tx pgx.Tx, code string) (string, bool, error) {
	var sid string
	err := tx.QueryRow(ctx, "SELECT space_id::text FROM household.invite_codes WHERE code=$1", code).Scan(&sid)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", false, nil
	}
	return sid, err == nil, err
}

func (pgInviteRepository) FindUsable(ctx context.Context, tx pgx.Tx, code string, now time.Time) (spaceName string, members int, found bool, err error) {
	err = tx.QueryRow(ctx, `SELECT s.name,(SELECT count(*) FROM household.space_members WHERE space_id=s.id) FROM household.invite_codes i JOIN household.spaces s ON s.id=i.space_id WHERE i.code=$1 AND i.revoked_at IS NULL AND i.expires_at>$2 AND s.dissolved_at IS NULL`, code, now).Scan(&spaceName, &members)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", 0, false, nil
	}
	return spaceName, members, err == nil, err
}

// LimitWait giới hạn thời gian chờ khóa và thời gian chạy câu lệnh trong giao dịch hiện tại.
func (pgInviteRepository) LimitWait(ctx context.Context, tx pgx.Tx) error {
	_, err := tx.Exec(ctx, "SET LOCAL lock_timeout = '3s'; SET LOCAL statement_timeout = '10s'")
	return err
}

// CountAttempt cộng một lần nhập mã trong cửa sổ một giờ và trả về tổng số lần.
func (pgInviteRepository) CountAttempt(ctx context.Context, tx pgx.Tx, user string, now time.Time) (int, error) {
	var n int
	err := tx.QueryRow(ctx, `INSERT INTO household.join_attempts(user_id,window_start,hits) VALUES($1,$2,1) ON CONFLICT(user_id) DO UPDATE SET hits=CASE WHEN household.join_attempts.window_start<=$2-interval '1 hour' THEN 1 ELSE household.join_attempts.hits+1 END,window_start=CASE WHEN household.join_attempts.window_start<=$2-interval '1 hour' THEN $2 ELSE household.join_attempts.window_start END RETURNING hits`, user, now).Scan(&n)
	return n, err
}
