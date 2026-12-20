package accounts

import (
	"context"
	"net/http"
	"sort"
	"strings"
	"time"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

func (s *Service) RegisterGroups(mux *http.ServeMux) {
	for pattern, handler := range map[string]platform.Handler{
		"GET /it4788/v1/spaces": s.listSpaces, "POST /it4788/v1/spaces": s.createSpace,
		"GET /it4788/v1/spaces/{sid}": s.getSpace, "PATCH /it4788/v1/spaces/{sid}": s.updateSpace,
		"GET /it4788/v1/spaces/{sid}/invites/current": s.currentInvite,
		"POST /it4788/v1/spaces/{sid}/invites":        s.createInvite, "DELETE /it4788/v1/spaces/{sid}/invites/current": s.revokeInvite,
		"POST /it4788/v1/spaces/join": s.joinSpace, "POST /it4788/v1/spaces/{sid}/leave": s.leaveSpace,
		"DELETE /it4788/v1/spaces/{sid}/members/{userId}": s.removeMember, "POST /it4788/v1/spaces/{sid}/leader-transfer": s.transferLeader,
	} {
		mux.HandleFunc(pattern, platform.Handle(handler))
	}
}
func groupUser(r *http.Request) error {
	if platform.Current(r).SystemRole == "admin" {
		return platform.NotFound()
	}
	return nil
}
func (s *Service) listSpaces(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	role, err := s.db.CheckActor(r.Context(), s.db.Pool, platform.Current(r).UserID)
	if err != nil {
		return err
	}
	if role != "user" {
		return platform.NotFound()
	}
	items, err := s.spaces.ListFor(r.Context(), s.db.Pool, platform.Current(r).UserID)
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"items": items})
	return nil
}
func (s *Service) createSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	var in struct {
		Name string `json:"name"`
		Copy struct {
			Lists   bool `json:"lists"`
			Lots    bool `json:"lots"`
			Recipes bool `json:"recipes"`
		} `json:"copyPersonalData"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	if err := validateGroupName(in.Name); err != nil {
		return err
	}
	uid := platform.Current(r).UserID
	sid := platform.ID()
	err := s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		if err := s.members.LockUser(r.Context(), tx, uid); err != nil {
			return err
		}
		role, err := s.db.LockActor(r.Context(), tx, uid)
		if err != nil {
			return err
		}
		if role != "user" {
			return platform.NotFound()
		}
		exists, err := s.members.HasFamily(r.Context(), tx, uid)
		if err != nil {
			return err
		}
		if exists {
			return platform.Rule("Bạn đã tham gia một nhóm gia đình")
		}
		if err := s.spaces.CreateFamily(r.Context(), tx, sid, strings.TrimSpace(in.Name), uid); err != nil {
			return err
		}
		if in.Copy.Lists || in.Copy.Lots || in.Copy.Recipes {
			source, err := s.members.PersonalSpace(r.Context(), tx, uid)
			if err != nil {
				return err
			}
			if err := s.db.Enqueue(r.Context(), tx, "space.copy", sid, map[string]any{"sourceSpaceId": source, "targetSpaceId": sid, "userId": uid, "lists": in.Copy.Lists, "lots": in.Copy.Lots, "recipes": in.Copy.Recipes}, s.db.Clock.Now()); err != nil {
				return err
			}
		}
		return s.db.Activity(r.Context(), tx, sid, uid, "space.created", sid, map[string]any{"name": in.Name})
	})
	if err != nil {
		return err
	}
	platform.Write(w, 201, map[string]any{"id": sid, "kind": "family", "name": strings.TrimSpace(in.Name)})
	return nil
}
func (s *Service) getSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid := r.PathValue("sid")
	if _, err := s.db.RequireMember(r.Context(), s.db.Pool, sid, platform.Current(r).UserID); err != nil {
		return err
	}
	space, err := s.spaces.Overview(r.Context(), s.db.Pool, sid)
	if err != nil {
		return err
	}
	members, err := s.members.List(r.Context(), s.db.Pool, sid)
	if err != nil {
		return err
	}
	recent, err := s.spaces.RecentActivity(r.Context(), s.db.Pool, sid)
	if err != nil {
		return err
	}
	versionTag(w, space.Version)
	platform.Write(w, 200, map[string]any{"version": space.Version, "id": sid, "name": space.Name, "kind": space.Kind, "changeSeq": space.ChangeSeq, "members": members, "recentActivity": recent})
	return nil
}
func (s *Service) lockFamily(ctx context.Context, tx pgx.Tx, sid, uid string) (membership, error) {
	if err := s.spaces.Lock(ctx, tx, sid); err != nil {
		return membership{}, err
	}
	role, err := s.db.LockMember(ctx, tx, sid, uid)
	if err != nil {
		return membership{}, err
	}
	kind, err := s.spaces.Kind(ctx, tx, sid)
	if err != nil {
		return membership{}, err
	}
	m := membership{role: MemberRole(role), kind: kind}
	return m, m.RequireFamily()
}
func (s *Service) updateSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	var in struct {
		Name   *string `json:"name"`
		Avatar *string `json:"avatarObjectId"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	if in.Name != nil {
		if err := validateGroupName(*in.Name); err != nil {
			return err
		}
	}
	sid, uid := r.PathValue("sid"), platform.Current(r).UserID
	base, err := requestVersion(r)
	if err != nil {
		return err
	}
	var revision int64
	overwritten := []string{}
	err = s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		actor, err := s.lockFamily(r.Context(), tx, sid, uid)
		if err != nil {
			return err
		}
		if err = actor.RequireLeader(); err != nil {
			return err
		}
		current, err := s.spaces.Profile(r.Context(), tx, sid)
		if err != nil {
			return err
		}
		patch := map[string]any{}
		if in.Name != nil {
			patch["name"] = strings.TrimSpace(*in.Name)
		}
		if in.Avatar != nil {
			var desired any
			if *in.Avatar != "" {
				desired = *in.Avatar
			}
			patch["avatarObjectId"] = desired
		}
		overwritten, err = s.spaces.OverwrittenFields(r.Context(), tx, sid, base, current.Version, patch, map[string]any{"name": current.Name, "avatarObjectId": current.Avatar})
		if err != nil {
			return err
		}
		if in.Name != nil {
			current.Name = strings.TrimSpace(*in.Name)
		}
		if in.Avatar != nil {
			if *in.Avatar == "" {
				current.Avatar = nil
			} else {
				if s.ValidateMedia == nil {
					return platform.Rule("Dịch vụ xác thực ảnh chưa được cấu hình")
				}
				if err = s.ValidateMedia(r.Context(), tx, uid, "space", sid, *in.Avatar); err != nil {
					return err
				}
				current.Avatar = in.Avatar
			}
		}
		if revision, err = s.spaces.UpdateProfile(r.Context(), tx, sid, current.Name, current.Avatar); err != nil {
			return err
		}
		return s.db.Activity(r.Context(), tx, sid, uid, "space.updated", sid, map[string]any{"name": current.Name})
	})
	if err != nil {
		return err
	}
	versionTag(w, revision)
	platform.Write(w, 200, map[string]any{"id": sid, "version": revision, "overwrittenFields": overwritten})
	return nil
}
func (s *Service) inviteCapacity(ctx context.Context, tx pgx.Tx, sid string) (groupCapacity, error) {
	count, err := s.members.Count(ctx, tx, sid)
	if err != nil {
		return groupCapacity{}, err
	}
	capacity := groupCapacity{Count: count, Maximum: s.configInt(ctx, tx, "group.maxMembers", 10)}
	return capacity, capacity.CheckRoom()
}
func (s *Service) currentInvite(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid, uid := r.PathValue("sid"), platform.Current(r).UserID
	out := map[string]any{"status": "none", "code": nil, "expiresAt": nil, "link": nil}
	err := s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		actor, err := s.lockFamily(r.Context(), tx, sid, uid)
		if err != nil {
			return err
		}
		if err = actor.RequireLeader(); err != nil {
			return err
		}
		capacity, err := s.inviteCapacity(r.Context(), tx, sid)
		if err != nil {
			return err
		}
		out["memberCount"], out["maxMembers"] = capacity.Count, capacity.Maximum
		current, found, err := s.invites.Current(r.Context(), tx, sid)
		if err != nil || !found {
			return err
		}
		out["status"], out["code"], out["expiresAt"], out["link"] = "active", current.Code, current.ExpiresAt, inviteLink(s.InviteBaseURL, current.Code)
		if !s.db.Clock.Now().Before(current.ExpiresAt) {
			out["status"] = "expired"
		}
		return nil
	})
	if err != nil {
		return err
	}
	platform.Write(w, 200, out)
	return nil
}
func (s *Service) createInvite(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid, uid := r.PathValue("sid"), platform.Current(r).UserID
	code, err := s.inviteCodes.Generate()
	if err != nil {
		return err
	}
	expires := s.db.Clock.Now()
	err = s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		actor, err := s.lockFamily(r.Context(), tx, sid, uid)
		if err != nil {
			return err
		}
		if err = actor.RequireLeader(); err != nil {
			return err
		}
		if _, err = s.inviteCapacity(r.Context(), tx, sid); err != nil {
			return err
		}
		expires = s.db.Clock.Now().Add(time.Duration(s.configInt(r.Context(), tx, "invite.ttlHours", 48)) * time.Hour)
		if err = s.invites.RevokeActive(r.Context(), tx, sid, s.db.Clock.Now()); err != nil {
			return err
		}
		return s.invites.Create(r.Context(), tx, sid, uid, invite{Code: code, ExpiresAt: expires})
	})
	if err != nil {
		return err
	}
	platform.Write(w, 201, map[string]any{"code": code, "expiresAt": expires, "link": inviteLink(s.InviteBaseURL, code)})
	return nil
}
func (s *Service) revokeInvite(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid, uid := r.PathValue("sid"), platform.Current(r).UserID
	err := s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		actor, err := s.lockFamily(r.Context(), tx, sid, uid)
		if err != nil {
			return err
		}
		if err = actor.RequireLeader(); err != nil {
			return err
		}
		return s.invites.RevokeActive(r.Context(), tx, sid, s.db.Clock.Now())
	})
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"revoked": true})
	return nil
}
func (s *Service) joinAttempt(ctx context.Context, user string) error {
	tx, err := s.db.Pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.WithoutCancel(ctx))
	if _, err := tx.Exec(ctx, "SET LOCAL lock_timeout = '3s'; SET LOCAL statement_timeout = '10s'"); err != nil {
		return err
	}
	role, err := s.db.LockActor(ctx, tx, user)
	if err != nil {
		return err
	}
	if role != "user" {
		return platform.NotFound()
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
func (s *Service) joinSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	var in struct {
		Code   string `json:"code"`
		DryRun bool   `json:"dryRun"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	uid := platform.Current(r).UserID
	if err := s.joinAttempt(r.Context(), uid); err != nil {
		return err
	}
	var err error
	in.Code, err = normalizeInvite(in.Code)
	if err != nil {
		return err
	}
	var result map[string]any
	err = s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		sid, found, err := s.invites.SpaceOf(r.Context(), tx, in.Code)
		if err != nil {
			return err
		}
		if !found {
			return platform.Rule("Mã mời sai hoặc đã hết hạn")
		}
		if err = s.spaces.Lock(r.Context(), tx, sid); err != nil {
			return err
		}
		name, count, found, err := s.invites.FindUsable(r.Context(), tx, in.Code, s.db.Clock.Now())
		if err != nil {
			return err
		}
		if !found {
			return platform.Rule("Mã mời sai hoặc đã hết hạn")
		}
		if err = s.members.LockActiveUser(r.Context(), tx, uid); err != nil {
			return err
		}
		role, err := s.db.LockActor(r.Context(), tx, uid)
		if err != nil {
			return err
		}
		if role != "user" {
			return platform.NotFound()
		}
		family, err := s.members.FamilyOf(r.Context(), tx, uid)
		if err != nil {
			return err
		}
		if family.SpaceID != "" && family.SpaceID != sid {
			return platform.Rule("Bạn đã tham gia một nhóm gia đình")
		}
		capacity := groupCapacity{Count: count, Maximum: s.configInt(r.Context(), tx, "group.maxMembers", 10)}
		if family.SpaceID == "" {
			if err = capacity.CheckRoom(); err != nil {
				return err
			}
		}
		leader, leaderName, err := s.members.Leader(r.Context(), tx, sid)
		if err != nil {
			return err
		}
		result = map[string]any{"id": sid, "name": name, "leaderName": leaderName, "memberCount": count, "maxMembers": capacity.Maximum, "dryRun": in.DryRun, "role": "", "joinedAt": nil}
		if family.SpaceID == sid {
			result["role"], result["joinedAt"] = family.Role, family.JoinedAt
			return nil
		}
		if in.DryRun {
			return nil
		}
		joined, err := s.members.Add(r.Context(), tx, sid, uid, s.db.Clock.Now())
		if err != nil {
			return err
		}
		result["role"], result["joinedAt"], result["memberCount"] = "member", joined, count+1
		if err = s.groupEvents.MemberJoined(r.Context(), tx, sid, name, leader, uid); err != nil {
			return err
		}
		return s.db.Activity(r.Context(), tx, sid, uid, "member.joined", uid, map[string]any{"userId": uid})
	})
	if err != nil {
		return err
	}
	platform.Write(w, 200, result)
	return nil
}
func (s *Service) leaveSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid, uid := r.PathValue("sid"), platform.Current(r).UserID
	err := s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		actor, err := s.lockFamily(r.Context(), tx, sid, uid)
		if err != nil {
			return err
		}
		n, err := s.members.Count(r.Context(), tx, sid)
		if err != nil {
			return err
		}
		if err = actor.CanLeave(n); err != nil {
			return err
		}
		if err = s.members.Remove(r.Context(), tx, sid, uid); err != nil {
			return err
		}
		if s.db.MemberLeave != nil {
			if err = s.db.MemberLeave(r.Context(), tx, sid, uid); err != nil {
				return err
			}
		}
		if actor.IsLeader() {
			if err = s.invites.RevokeActive(r.Context(), tx, sid, s.db.Clock.Now()); err != nil {
				return err
			}
			if err = s.spaces.Dissolve(r.Context(), tx, sid, s.db.Clock.Now()); err != nil {
				return err
			}
			if err = s.db.Enqueue(r.Context(), tx, "space.purge", sid, map[string]any{"spaceId": sid}, s.db.Clock.Now()); err != nil {
				return err
			}
		}
		return s.db.Activity(r.Context(), tx, sid, uid, "member.left", uid, map[string]any{"dissolved": actor.IsLeader()})
	})
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"left": true})
	return nil
}
func (s *Service) removeMember(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid, uid, target := r.PathValue("sid"), platform.Current(r).UserID, r.PathValue("userId")
	if uid == target {
		return platform.Rule("Dùng chức năng rời nhóm để rời nhóm")
	}
	err := s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		actor, err := s.lockFamily(r.Context(), tx, sid, uid)
		if err != nil {
			return err
		}
		if err = actor.RequireLeader(); err != nil {
			return err
		}
		removed, err := s.members.RemoveOrdinary(r.Context(), tx, sid, target)
		if err != nil {
			return err
		}
		if !removed {
			return platform.NotFound()
		}
		if s.db.MemberLeave != nil {
			if err = s.db.MemberLeave(r.Context(), tx, sid, target); err != nil {
				return err
			}
		}
		if err = s.groupEvents.MemberRemoved(r.Context(), tx, sid, target); err != nil {
			return err
		}
		return s.db.Activity(r.Context(), tx, sid, uid, "member.removed", target, map[string]any{"userId": target})
	})
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"removed": true})
	return nil
}
func (s *Service) transferLeader(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	var in struct {
		UserID string `json:"userId"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	sid, uid := r.PathValue("sid"), platform.Current(r).UserID
	if in.UserID == uid || in.UserID == "" {
		return platform.Invalid("Cần chọn thành viên khác")
	}
	err := s.db.Tx(r.Context(), func(tx pgx.Tx) error {
		if err := s.spaces.Lock(r.Context(), tx, sid); err != nil {
			return err
		}
		users := []string{uid, in.UserID}
		sort.Strings(users)
		roles := map[string]MemberRole{}
		for _, u := range users {
			role, err := s.db.LockMember(r.Context(), tx, sid, u)
			if err != nil {
				return err
			}
			roles[u] = MemberRole(role)
		}
		if err := (membership{role: roles[uid]}).CanTransferTo(roles[in.UserID]); err != nil {
			return err
		}
		kind, err := s.spaces.Kind(r.Context(), tx, sid)
		if err != nil {
			return err
		}
		if err := kind.CanChangeLeader(); err != nil {
			return err
		}
		if err := s.members.SetRole(r.Context(), tx, sid, uid, roleMember); err != nil {
			return err
		}
		if err := s.members.SetRole(r.Context(), tx, sid, in.UserID, roleLeader); err != nil {
			return err
		}
		if err := s.groupEvents.LeaderTransferred(r.Context(), tx, sid, in.UserID); err != nil {
			return err
		}
		return s.db.Activity(r.Context(), tx, sid, uid, "leader.transferred", in.UserID, map[string]any{"userId": in.UserID})
	})
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"leaderId": in.UserID})
	return nil
}
