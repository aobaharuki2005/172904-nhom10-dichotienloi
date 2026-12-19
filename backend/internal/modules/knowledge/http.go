package knowledge

import (
	"context"
	"encoding/hex"
	"net/http"
	"strconv"
	"strings"

	"dicho/internal/platform"
)

const searchPath = "/it4788/v1/spaces/{sid}/knowledge/search"

func validUUID(id string) bool {
	if len(id) != 36 || id[8] != '-' || id[13] != '-' || id[18] != '-' || id[23] != '-' {
		return false
	}
	_, err := hex.DecodeString(strings.ReplaceAll(id, "-", ""))
	return err == nil
}

func (s *Service) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET "+searchPath, platform.Handle(func(w http.ResponseWriter, r *http.Request) error {
		sid := r.PathValue("sid")
		if !validUUID(sid) {
			return platform.NotFound()
		}
		limit := 0
		if raw := r.URL.Query().Get("limit"); raw != "" {
			parsed, err := strconv.Atoi(raw)
			if err != nil {
				return platform.Invalid("Giới hạn kết quả từ 1–20")
			}
			limit = parsed
		}
		query := strings.TrimSpace(r.URL.Query().Get("q"))
		if _, err := normalizeQuery(query); err != nil {
			return err
		}
		if _, err := normalizeLimit(limit); err != nil && limit != 0 {
			return err
		}
		if _, err := s.db.RequireMember(r.Context(), s.db.Pool, sid, platform.Current(r).UserID); err != nil {
			return err
		}
		out, err := s.Search(r.Context(), query, limit)
		if err != nil {
			return err
		}
		platform.Write(w, http.StatusOK, out)
		return nil
	}))
}

// SearchForMember verifies membership before searching, mirroring the HTTP route.
func (s *Service) SearchForMember(ctx context.Context, user, sid, query string, limit int) (SearchResult, error) {
	if !validUUID(user) || !validUUID(sid) {
		return SearchResult{Items: []Hit{}}, platform.NotFound()
	}
	if _, err := s.db.RequireMember(ctx, s.db.Pool, sid, user); err != nil {
		return SearchResult{Items: []Hit{}}, err
	}
	return s.Search(ctx, query, limit)
}
