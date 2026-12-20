package accounts

import (
	"context"
	"sort"
	"strings"
	"time"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

type mediaValidator func(ctx context.Context, tx pgx.Tx, user, purpose, owner, object string) error

// groupSettings là phần cấu hình mà nhóm cần; đọc trễ vì một số giá trị được gán sau accounts.New.
type groupSettings interface {
	configInt(ctx context.Context, q platform.Querier, key string, fallback int) int
	inviteBaseURL() string
	mediaValidator() mediaValidator
}

// groupService hiện thực các use case của nhóm (UC05, UC06, UC07).
type groupService struct {
	db       *platform.DB
	settings groupSettings
	groups   groupRepository
	members  memberRepository
	invites  inviteRepository
	codes    InviteCodeGenerator
	notifier groupNotifier
}

func newGroupService(db *platform.DB, settings groupSettings) *groupService {
	return &groupService{db: db, settings: settings, groups: pgGroupRepository{}, members: pgMemberRepository{}, invites: pgInviteRepository{}, codes: randomInviteCodeGenerator{}, notifier: queueGroupNotifier{db}}
}

type copySelection struct {
	Lists   bool `json:"lists"`
	Lots    bool `json:"lots"`
	Recipes bool `json:"recipes"`
}

func (c copySelection) Any() bool { return c.Lists || c.Lots || c.Recipes }

type groupPatch struct {
	Name   *string `json:"name"`
	Avatar *string `json:"avatarObjectId"`
}

// inviteStatus là trạng thái mã mời hiện tại; Invite nil khi nhóm chưa có mã.
type inviteStatus struct {
	Capacity groupCapacity
	Invite   *invite
	Expired  bool
}

// joinResult mô tả nhóm sắp hoặc vừa tham gia; Role rỗng khi chưa là thành viên.
type joinResult struct {
	SpaceID, Name, LeaderName string
	Capacity                  groupCapacity
	Role                      MemberRole
	JoinedAt                  *time.Time
}

func (s *groupService) ListSpaces(ctx context.Context, uid string) ([]map[string]any, error) {
	role, err := s.db.CheckActor(ctx, s.db.Pool, uid)
	if err != nil {
		return nil, err
	}
	if role != "user" {
		return nil, platform.NotFound()
	}
	return s.groups.ListFor(ctx, s.db.Pool, uid)
}

func (s *groupService) GetSpace(ctx context.Context, sid, uid string) (groupOverview, error) {
	if _, err := s.db.RequireMember(ctx, s.db.Pool, sid, uid); err != nil {
		return groupOverview{}, err
	}
	out, err := s.groups.Overview(ctx, s.db.Pool, sid)
	if err != nil {
		return out, err
	}
	if out.Members, err = s.members.List(ctx, s.db.Pool, sid); err != nil {
		return out, err
	}
	out.Recent, err = s.groups.RecentActivity(ctx, s.db.Pool, sid)
	return out, err
}

// CreateSpace tạo nhóm và trả về mã nhóm; người tạo là trưởng nhóm.
func (s *groupService) CreateSpace(ctx context.Context, uid, name string, selection copySelection) (string, error) {
	if err := validateGroupName(name); err != nil {
		return "", err
	}
	sid := platform.ID()
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if err := s.members.LockUser(ctx, tx, uid); err != nil {
			return err
		}
		if err := s.requireUser(ctx, tx, uid); err != nil {
			return err
		}
		exists, err := s.members.HasFamily(ctx, tx, uid)
		if err != nil {
			return err
		}
		if exists {
			return errAlreadyInFamily()
		}
		if err = s.groups.CreateFamily(ctx, tx, sid, strings.TrimSpace(name), uid); err != nil {
			return err
		}
		if err = s.copyPersonalData(ctx, tx, sid, uid, selection); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, sid, uid, "space.created", sid, map[string]any{"name": name})
	})
	return sid, err
}

// copyPersonalData xếp hàng việc sao chép dữ liệu từ không gian cá nhân sang nhóm mới.
func (s *groupService) copyPersonalData(ctx context.Context, tx pgx.Tx, sid, uid string, selection copySelection) error {
	if !selection.Any() {
		return nil
	}
	source, err := s.members.PersonalSpace(ctx, tx, uid)
	if err != nil {
		return err
	}
	return s.db.Enqueue(ctx, tx, "space.copy", sid, map[string]any{"sourceSpaceId": source, "targetSpaceId": sid, "userId": uid, "lists": selection.Lists, "lots": selection.Lots, "recipes": selection.Recipes}, s.db.Clock.Now())
}

// requireUser khóa quyền của người gọi và từ chối quản trị viên (BR23).
func (s *groupService) requireUser(ctx context.Context, tx pgx.Tx, uid string) error {
	role, err := s.db.LockActor(ctx, tx, uid)
	if err != nil {
		return err
	}
	if role != "user" {
		return platform.NotFound()
	}
	return nil
}

// lockFamily khóa nhóm rồi khóa tư cách thành viên của người gọi; chỉ chấp nhận nhóm gia đình.
func (s *groupService) lockFamily(ctx context.Context, tx pgx.Tx, sid, uid string) (membership, error) {
	if err := s.groups.Lock(ctx, tx, sid); err != nil {
		return membership{}, err
	}
	role, err := s.db.LockMember(ctx, tx, sid, uid)
	if err != nil {
		return membership{}, err
	}
	kind, err := s.groups.Kind(ctx, tx, sid)
	if err != nil {
		return membership{}, err
	}
	m := membership{role: MemberRole(role), kind: kind}
	return m, m.RequireFamily()
}

// asLeader chạy thao tác chỉ dành cho trưởng nhóm trong một giao dịch đã khóa nhóm.
func (s *groupService) asLeader(ctx context.Context, sid, uid string, action func(tx pgx.Tx) error) error {
	return s.db.Tx(ctx, func(tx pgx.Tx) error {
		m, err := s.lockFamily(ctx, tx, sid, uid)
		if err != nil {
			return err
		}
		if err = m.RequireLeader(); err != nil {
			return err
		}
		return action(tx)
	})
}

// UpdateSpace trả về phiên bản mới và tên các trường đã ghi đè thay đổi của người khác.
func (s *groupService) UpdateSpace(ctx context.Context, sid, uid string, version int64, c groupPatch) (int64, []string, error) {
	var revision int64
	overwritten := []string{}
	err := s.asLeader(ctx, sid, uid, func(tx pgx.Tx) error {
		current, err := s.groups.Profile(ctx, tx, sid)
		if err != nil {
			return err
		}
		overwritten, err = s.groups.OverwrittenFields(ctx, tx, sid, version, current.Version, c.metadata(), map[string]any{"name": current.Name, "avatarObjectId": current.Avatar})
		if err != nil {
			return err
		}
		if c.Name != nil {
			current.Name = strings.TrimSpace(*c.Name)
		}
		if c.Avatar != nil {
			if current.Avatar, err = s.newAvatar(ctx, tx, sid, uid, *c.Avatar); err != nil {
				return err
			}
		}
		if revision, err = s.groups.UpdateProfile(ctx, tx, sid, current.Name, current.Avatar); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, sid, uid, "space.updated", sid, map[string]any{"name": current.Name})
	})
	return revision, overwritten, err
}

func (c groupPatch) validate() error {
	if c.Name == nil {
		return nil
	}
	return validateGroupName(*c.Name)
}

func (c groupPatch) metadata() map[string]any {
	patch := map[string]any{}
	if c.Name != nil {
		patch["name"] = strings.TrimSpace(*c.Name)
	}
	if c.Avatar != nil {
		var desired any
		if *c.Avatar != "" {
			desired = *c.Avatar
		}
		patch["avatarObjectId"] = desired
	}
	return patch
}

// newAvatar trả về nil khi người dùng gỡ ảnh, ngược lại kiểm tra quyền dùng ảnh.
func (s *groupService) newAvatar(ctx context.Context, tx pgx.Tx, sid, uid, object string) (*string, error) {
	if object == "" {
		return nil, nil
	}
	validate := s.settings.mediaValidator()
	if validate == nil {
		return nil, platform.Rule("Dịch vụ xác thực ảnh chưa được cấu hình")
	}
	return &object, validate(ctx, tx, uid, "space", sid, object)
}

func (s *groupService) capacity(ctx context.Context, tx pgx.Tx, sid string) (groupCapacity, error) {
	count, err := s.members.Count(ctx, tx, sid)
	if err != nil {
		return groupCapacity{}, err
	}
	return groupCapacity{Count: count, Maximum: s.maxMembers(ctx, tx)}, nil
}

func (s *groupService) maxMembers(ctx context.Context, tx pgx.Tx) int {
	return s.settings.configInt(ctx, tx, "group.maxMembers", 10)
}

func (s *groupService) CurrentInvite(ctx context.Context, sid, uid string) (inviteStatus, error) {
	var out inviteStatus
	err := s.asLeader(ctx, sid, uid, func(tx pgx.Tx) error {
		out = inviteStatus{}
		capacity, err := s.capacity(ctx, tx, sid)
		if err != nil {
			return err
		}
		if err = capacity.CheckRoom(); err != nil {
			return err
		}
		out.Capacity = capacity
		current, found, err := s.invites.Current(ctx, tx, sid)
		if err != nil || !found {
			return err
		}
		out.Invite, out.Expired = &current, !s.db.Clock.Now().Before(current.ExpiresAt)
		return nil
	})
	return out, err
}

// CreateInvite tạo mã mới và thu hồi mã cũ.
func (s *groupService) CreateInvite(ctx context.Context, sid, uid string) (invite, error) {
	code, err := s.codes.Generate()
	if err != nil {
		return invite{}, err
	}
	out := invite{Code: code}
	err = s.asLeader(ctx, sid, uid, func(tx pgx.Tx) error {
		capacity, err := s.capacity(ctx, tx, sid)
		if err != nil {
			return err
		}
		if err = capacity.CheckRoom(); err != nil {
			return err
		}
		out.ExpiresAt = s.db.Clock.Now().Add(time.Duration(s.settings.configInt(ctx, tx, "invite.ttlHours", 48)) * time.Hour)
		if err = s.invites.RevokeActive(ctx, tx, sid, s.db.Clock.Now()); err != nil {
			return err
		}
		return s.invites.Create(ctx, tx, sid, uid, out)
	})
	return out, err
}

func (s *groupService) RevokeInvite(ctx context.Context, sid, uid string) error {
	return s.asLeader(ctx, sid, uid, func(tx pgx.Tx) error {
		return s.invites.RevokeActive(ctx, tx, sid, s.db.Clock.Now())
	})
}

func (s *groupService) InviteLink(code string) string {
	return inviteLink(s.settings.inviteBaseURL(), code)
}

// recordJoinAttempt ghi lượt nhập mã trong giao dịch riêng, để lượt sai vẫn được tính khi yêu cầu bị hủy.
func (s *groupService) recordJoinAttempt(ctx context.Context, user string) error {
	tx, err := s.db.Pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.WithoutCancel(ctx))
	if err = s.invites.LimitWait(ctx, tx); err != nil {
		return err
	}
	if err = s.requireUser(ctx, tx, user); err != nil {
		return err
	}
	n, err := s.invites.CountAttempt(ctx, tx, user, s.db.Clock.Now())
	if err != nil {
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	if n > 10 {
		return platform.Err(429, 4290, "Chỉ được nhập mã mời tối đa 10 lần mỗi giờ")
	}
	return nil
}

func errAlreadyInFamily() error { return platform.Rule("Bạn đã tham gia một nhóm gia đình") }
func errInviteUnusable() error  { return platform.Rule("Mã mời sai hoặc đã hết hạn") }

// PreviewJoin kiểm tra mã và trả về thông tin nhóm, chưa tham gia.
func (s *groupService) PreviewJoin(ctx context.Context, uid, code string) (joinResult, error) {
	return s.withInvite(ctx, uid, code, func(pgx.Tx, *joinResult, string) error { return nil })
}

// Join tham gia nhóm bằng mã; người đã là thành viên nhận lại thông tin hiện có.
func (s *groupService) Join(ctx context.Context, uid, code string) (joinResult, error) {
	return s.withInvite(ctx, uid, code, func(tx pgx.Tx, out *joinResult, leader string) error {
		if out.Role != "" {
			return nil
		}
		joined, err := s.members.Add(ctx, tx, out.SpaceID, uid, s.db.Clock.Now())
		if err != nil {
			return err
		}
		out.Role, out.JoinedAt = roleMember, &joined
		out.Capacity.Count++
		if err = s.notifier.MemberJoined(ctx, tx, out.SpaceID, out.Name, leader, uid); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, out.SpaceID, uid, "member.joined", uid, map[string]any{"userId": uid})
	})
}

// withInvite tính lượt nhập mã, kiểm tra mã và điều kiện tham gia, rồi chạy action trong cùng giao dịch.
func (s *groupService) withInvite(ctx context.Context, uid, code string, action func(tx pgx.Tx, out *joinResult, leader string) error) (joinResult, error) {
	var out joinResult
	if err := s.recordJoinAttempt(ctx, uid); err != nil {
		return out, err
	}
	code, err := normalizeInvite(code)
	if err != nil {
		return out, err
	}
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if out, err = s.lockInvitedGroup(ctx, tx, code); err != nil {
			return err
		}
		if err = s.checkJoiner(ctx, tx, uid, &out); err != nil {
			return err
		}
		var leader string
		if leader, out.LeaderName, err = s.members.Leader(ctx, tx, out.SpaceID); err != nil {
			return err
		}
		return action(tx, &out, leader)
	})
	return out, err
}

// lockInvitedGroup khóa nhóm của mã rồi mới kiểm tra mã còn dùng được.
func (s *groupService) lockInvitedGroup(ctx context.Context, tx pgx.Tx, code string) (joinResult, error) {
	sid, found, err := s.invites.SpaceOf(ctx, tx, code)
	if err != nil {
		return joinResult{}, err
	}
	if !found {
		return joinResult{}, errInviteUnusable()
	}
	if err = s.groups.Lock(ctx, tx, sid); err != nil {
		return joinResult{}, err
	}
	name, count, found, err := s.invites.FindUsable(ctx, tx, code, s.db.Clock.Now())
	if err != nil {
		return joinResult{}, err
	}
	if !found {
		return joinResult{}, errInviteUnusable()
	}
	return joinResult{SpaceID: sid, Name: name, Capacity: groupCapacity{Count: count}}, nil
}

// checkJoiner khóa tài khoản, điền vai trò nếu đã là thành viên, và chặn khi ở nhóm khác hoặc nhóm đầy.
func (s *groupService) checkJoiner(ctx context.Context, tx pgx.Tx, uid string, out *joinResult) error {
	if err := s.members.LockActiveUser(ctx, tx, uid); err != nil {
		return err
	}
	if err := s.requireUser(ctx, tx, uid); err != nil {
		return err
	}
	family, err := s.members.FamilyOf(ctx, tx, uid)
	if err != nil {
		return err
	}
	if family.SpaceID != "" && family.SpaceID != out.SpaceID {
		return errAlreadyInFamily()
	}
	out.Capacity.Maximum = s.maxMembers(ctx, tx)
	if family.SpaceID == "" {
		return out.Capacity.CheckRoom()
	}
	out.Role, out.JoinedAt = family.Role, &family.JoinedAt
	return nil
}

// Leave rời nhóm; trưởng nhóm là người cuối cùng thì nhóm giải tán.
func (s *groupService) Leave(ctx context.Context, sid, uid string) error {
	return s.db.Tx(ctx, func(tx pgx.Tx) error {
		m, err := s.lockFamily(ctx, tx, sid, uid)
		if err != nil {
			return err
		}
		count, err := s.members.Count(ctx, tx, sid)
		if err != nil {
			return err
		}
		if err = m.CanLeave(count); err != nil {
			return err
		}
		if err = s.members.Remove(ctx, tx, sid, uid); err != nil {
			return err
		}
		if err = s.memberLeft(ctx, tx, sid, uid); err != nil {
			return err
		}
		if m.IsLeader() {
			if err = s.dissolve(ctx, tx, sid); err != nil {
				return err
			}
		}
		return s.db.Activity(ctx, tx, sid, uid, "member.left", uid, map[string]any{"dissolved": m.IsLeader()})
	})
}

func (s *groupService) dissolve(ctx context.Context, tx pgx.Tx, sid string) error {
	if err := s.invites.RevokeActive(ctx, tx, sid, s.db.Clock.Now()); err != nil {
		return err
	}
	if err := s.groups.Dissolve(ctx, tx, sid, s.db.Clock.Now()); err != nil {
		return err
	}
	return s.db.Enqueue(ctx, tx, "space.purge", sid, map[string]any{"spaceId": sid}, s.db.Clock.Now())
}

// memberLeft báo cho module khác dọn phần việc của người vừa rời (ví dụ mặt hàng được giao).
func (s *groupService) memberLeft(ctx context.Context, tx pgx.Tx, sid, user string) error {
	if s.db.MemberLeave == nil {
		return nil
	}
	return s.db.MemberLeave(ctx, tx, sid, user)
}

func (s *groupService) RemoveMember(ctx context.Context, sid, uid, target string) error {
	if uid == target {
		return platform.Rule("Dùng chức năng rời nhóm để rời nhóm")
	}
	return s.asLeader(ctx, sid, uid, func(tx pgx.Tx) error {
		removed, err := s.members.RemoveOrdinary(ctx, tx, sid, target)
		if err != nil {
			return err
		}
		if !removed {
			return platform.NotFound()
		}
		if err = s.memberLeft(ctx, tx, sid, target); err != nil {
			return err
		}
		if err = s.notifier.MemberRemoved(ctx, tx, sid, target); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, sid, uid, "member.removed", target, map[string]any{"userId": target})
	})
}

func (s *groupService) TransferLeader(ctx context.Context, sid, uid, target string) error {
	if target == uid || target == "" {
		return platform.Invalid("Cần chọn thành viên khác")
	}
	return s.db.Tx(ctx, func(tx pgx.Tx) error {
		err := s.checkTransfer(ctx, tx, sid, uid, target)
		if err != nil {
			return err
		}
		if err = s.members.SetRole(ctx, tx, sid, uid, roleMember); err != nil {
			return err
		}
		if err = s.members.SetRole(ctx, tx, sid, target, roleLeader); err != nil {
			return err
		}
		if err = s.notifier.LeaderTransferred(ctx, tx, sid, target); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, sid, uid, "leader.transferred", target, map[string]any{"userId": target})
	})
}

// checkTransfer khóa nhóm và hai thành viên rồi kiểm tra điều kiện chuyển quyền.
func (s *groupService) checkTransfer(ctx context.Context, tx pgx.Tx, sid, uid, target string) error {
	if err := s.groups.Lock(ctx, tx, sid); err != nil {
		return err
	}
	roles, err := s.lockMembers(ctx, tx, sid, uid, target)
	if err != nil {
		return err
	}
	if err = (membership{role: roles[uid]}).CanTransferTo(roles[target]); err != nil {
		return err
	}
	kind, err := s.groups.Kind(ctx, tx, sid)
	if err != nil {
		return err
	}
	return kind.CanChangeLeader()
}

// lockMembers khóa theo thứ tự ID để hai lần chuyển quyền đồng thời không khóa chéo nhau.
func (s *groupService) lockMembers(ctx context.Context, tx pgx.Tx, sid string, users ...string) (map[string]MemberRole, error) {
	sort.Strings(users)
	roles := make(map[string]MemberRole, len(users))
	for _, user := range users {
		role, err := s.db.LockMember(ctx, tx, sid, user)
		if err != nil {
			return nil, err
		}
		roles[user] = MemberRole(role)
	}
	return roles, nil
}
