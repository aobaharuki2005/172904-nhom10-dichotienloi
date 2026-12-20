package accounts

import (
	"context"
	"net/http"
	"strings"

	"dicho/internal/platform"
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

// joinAttempt ghi một lượt nhập mã mời của người dùng.
func (s *Service) joinAttempt(ctx context.Context, user string) error {
	return s.groups.recordJoinAttempt(ctx, user)
}

func (s *Service) inviteBaseURL() string          { return s.InviteBaseURL }
func (s *Service) mediaValidator() mediaValidator { return s.ValidateMedia }

func (s *Service) listSpaces(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	items, err := s.groups.ListSpaces(r.Context(), platform.Current(r).UserID)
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
		Name string        `json:"name"`
		Copy copySelection `json:"copyPersonalData"`
	}
	if err := platform.Decode(r, &in); err != nil {
		return err
	}
	sid, err := s.groups.CreateSpace(r.Context(), platform.Current(r).UserID, in.Name, in.Copy)
	if err != nil {
		return err
	}
	platform.Write(w, 201, map[string]any{"id": sid, "kind": kindFamily, "name": strings.TrimSpace(in.Name)})
	return nil
}

func (s *Service) getSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	sid := r.PathValue("sid")
	space, err := s.groups.GetSpace(r.Context(), sid, platform.Current(r).UserID)
	if err != nil {
		return err
	}
	versionTag(w, space.Version)
	platform.Write(w, 200, map[string]any{"version": space.Version, "id": sid, "name": space.Name, "kind": space.Kind, "changeSeq": space.ChangeSeq, "members": space.Members, "recentActivity": space.Recent})
	return nil
}

func (s *Service) updateSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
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
	revision, overwritten, err := s.groups.UpdateSpace(r.Context(), sid, platform.Current(r).UserID, base, in)
	if err != nil {
		return err
	}
	versionTag(w, revision)
	platform.Write(w, 200, map[string]any{"id": sid, "version": revision, "overwrittenFields": overwritten})
	return nil
}

func (s *Service) currentInvite(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	current, err := s.groups.CurrentInvite(r.Context(), r.PathValue("sid"), platform.Current(r).UserID)
	if err != nil {
		return err
	}
	out := map[string]any{"status": "none", "code": nil, "expiresAt": nil, "link": nil, "memberCount": current.Capacity.Count, "maxMembers": current.Capacity.Maximum}
	if current.Invite != nil {
		out["status"], out["code"], out["expiresAt"], out["link"] = "active", current.Invite.Code, current.Invite.ExpiresAt, s.groups.InviteLink(current.Invite.Code)
		if current.Expired {
			out["status"] = "expired"
		}
	}
	platform.Write(w, 200, out)
	return nil
}

func (s *Service) createInvite(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	code, err := s.groups.CreateInvite(r.Context(), r.PathValue("sid"), platform.Current(r).UserID)
	if err != nil {
		return err
	}
	platform.Write(w, 201, map[string]any{"code": code.Code, "expiresAt": code.ExpiresAt, "link": s.groups.InviteLink(code.Code)})
	return nil
}

func (s *Service) revokeInvite(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	if err := s.groups.RevokeInvite(r.Context(), r.PathValue("sid"), platform.Current(r).UserID); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"revoked": true})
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
	join := s.groups.Join
	if in.DryRun {
		join = s.groups.PreviewJoin
	}
	out, err := join(r.Context(), platform.Current(r).UserID, in.Code)
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"id": out.SpaceID, "name": out.Name, "leaderName": out.LeaderName, "memberCount": out.Capacity.Count, "maxMembers": out.Capacity.Maximum, "dryRun": in.DryRun, "role": out.Role, "joinedAt": out.JoinedAt})
	return nil
}

func (s *Service) leaveSpace(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	if err := s.groups.Leave(r.Context(), r.PathValue("sid"), platform.Current(r).UserID); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"left": true})
	return nil
}

func (s *Service) removeMember(w http.ResponseWriter, r *http.Request) error {
	if err := groupUser(r); err != nil {
		return err
	}
	if err := s.groups.RemoveMember(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, r.PathValue("userId")); err != nil {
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
	if err := s.groups.TransferLeader(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, in.UserID); err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"leaderId": in.UserID})
	return nil
}
