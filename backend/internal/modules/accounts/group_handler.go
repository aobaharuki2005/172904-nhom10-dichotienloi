package accounts

import (
	"context"
	"net/http"
	"strings"

	"dicho/internal/platform"
)

// RegisterGroups gắn các route của nhóm; Service chỉ là facade, việc xử lý nằm ở groupHandler.
func (s *Service) RegisterGroups(mux *http.ServeMux) { groupHandler{s.groups}.register(mux) }

// joinAttempt ghi một lượt nhập mã mời của người dùng.
func (s *Service) joinAttempt(ctx context.Context, user string) error {
	return s.groups.recordJoinAttempt(ctx, user)
}

func (s *Service) inviteBaseURL() string          { return s.InviteBaseURL }
func (s *Service) mediaValidator() mediaValidator { return s.ValidateMedia }

// groupHandler là controller HTTP của nhóm: đọc yêu cầu, gọi groupService, ghi phản hồi.
type groupHandler struct{ groups *groupService }

func (h groupHandler) register(mux *http.ServeMux) {
	for pattern, handler := range map[string]platform.Handler{
		"GET /it4788/v1/spaces": h.list, "POST /it4788/v1/spaces": h.create,
		"GET /it4788/v1/spaces/{sid}": h.get, "PATCH /it4788/v1/spaces/{sid}": h.update,
		"GET /it4788/v1/spaces/{sid}/invites/current": h.currentInvite,
		"POST /it4788/v1/spaces/{sid}/invites":        h.createInvite, "DELETE /it4788/v1/spaces/{sid}/invites/current": h.revokeInvite,
		"POST /it4788/v1/spaces/join": h.join, "POST /it4788/v1/spaces/{sid}/leave": h.leave,
		"DELETE /it4788/v1/spaces/{sid}/members/{userId}": h.removeMember, "POST /it4788/v1/spaces/{sid}/leader-transfer": h.transferLeader,
	} {
		mux.HandleFunc(pattern, platform.Handle(usersOnly(handler)))
	}
}

// usersOnly ẩn toàn bộ route nhóm với quản trị viên (BR23).
func usersOnly(next platform.Handler) platform.Handler {
	return func(w http.ResponseWriter, r *http.Request) error {
		if platform.Current(r).SystemRole == "admin" {
			return platform.NotFound()
		}
		return next(w, r)
	}
}

func (h groupHandler) list(w http.ResponseWriter, r *http.Request) error {
	items, err := h.groups.ListSpaces(r.Context(), platform.Current(r).UserID)
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"items": items})
	return nil
}

func (h groupHandler) create(w http.ResponseWriter, r *http.Request) error {
	var in struct {
		Name string        `json:"name"`
		Copy copySelection `json:"copyPersonalData"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	sid, err := h.groups.CreateSpace(r.Context(), platform.Current(r).UserID, in.Name, in.Copy)
	if err != nil {
		return err
	}
	platform.Write(w, 201, map[string]any{"id": sid, "kind": kindFamily, "name": strings.TrimSpace(in.Name)})
	return nil
}

func (h groupHandler) get(w http.ResponseWriter, r *http.Request) error {
	sid := r.PathValue("sid")
	space, err := h.groups.GetSpace(r.Context(), sid, platform.Current(r).UserID)
	if err != nil {
		return err
	}
	versionTag(w, space.Version)
	platform.Write(w, 200, map[string]any{"version": space.Version, "id": sid, "name": space.Name, "kind": space.Kind, "changeSeq": space.ChangeSeq, "members": space.Members, "recentActivity": space.Recent})
	return nil
}

func (h groupHandler) update(w http.ResponseWriter, r *http.Request) error {
	var in groupPatch
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	if err := in.validate(); err != nil {
		return err
	}
	base, err := requestVersion(r)
	if err != nil {
		return err
	}
	sid := r.PathValue("sid")
	revision, overwritten, err := h.groups.UpdateSpace(r.Context(), sid, platform.Current(r).UserID, base, in)
	if err != nil {
		return err
	}
	versionTag(w, revision)
	platform.Write(w, 200, map[string]any{"id": sid, "version": revision, "overwrittenFields": overwritten})
	return nil
}

func (h groupHandler) currentInvite(w http.ResponseWriter, r *http.Request) error {
	current, err := h.groups.CurrentInvite(r.Context(), r.PathValue("sid"), platform.Current(r).UserID)
	if err != nil {
		return err
	}
	out := map[string]any{"status": "none", "code": nil, "expiresAt": nil, "link": nil, "memberCount": current.Capacity.Count, "maxMembers": current.Capacity.Maximum}
	if current.Invite != nil {
		out["status"], out["code"], out["expiresAt"], out["link"] = "active", current.Invite.Code, current.Invite.ExpiresAt, h.groups.InviteLink(current.Invite.Code)
		if current.Expired {
			out["status"] = "expired"
		}
	}
	platform.Write(w, 200, out)
	return nil
}

func (h groupHandler) createInvite(w http.ResponseWriter, r *http.Request) error {
	code, err := h.groups.CreateInvite(r.Context(), r.PathValue("sid"), platform.Current(r).UserID)
	if err != nil {
		return err
	}
	platform.Write(w, 201, map[string]any{"code": code.Code, "expiresAt": code.ExpiresAt, "link": h.groups.InviteLink(code.Code)})
	return nil
}

func (h groupHandler) revokeInvite(w http.ResponseWriter, r *http.Request) error {
	if err := h.groups.RevokeInvite(r.Context(), r.PathValue("sid"), platform.Current(r).UserID); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"revoked": true})
	return nil
}

func (h groupHandler) join(w http.ResponseWriter, r *http.Request) error {
	var in struct {
		Code   string `json:"code"`
		DryRun bool   `json:"dryRun"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	join := h.groups.Join
	if in.DryRun {
		join = h.groups.PreviewJoin
	}
	out, err := join(r.Context(), platform.Current(r).UserID, in.Code)
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"id": out.SpaceID, "name": out.Name, "leaderName": out.LeaderName, "memberCount": out.Capacity.Count, "maxMembers": out.Capacity.Maximum, "dryRun": in.DryRun, "role": out.Role, "joinedAt": out.JoinedAt})
	return nil
}

func (h groupHandler) leave(w http.ResponseWriter, r *http.Request) error {
	if err := h.groups.Leave(r.Context(), r.PathValue("sid"), platform.Current(r).UserID); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"left": true})
	return nil
}

func (h groupHandler) removeMember(w http.ResponseWriter, r *http.Request) error {
	if err := h.groups.RemoveMember(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, r.PathValue("userId")); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"removed": true})
	return nil
}

func (h groupHandler) transferLeader(w http.ResponseWriter, r *http.Request) error {
	var in struct {
		UserID string `json:"userId"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	if err := h.groups.TransferLeader(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, in.UserID); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"leaderId": in.UserID})
	return nil
}
