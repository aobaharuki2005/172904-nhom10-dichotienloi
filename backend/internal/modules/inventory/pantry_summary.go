package inventory

import (
	"dicho/internal/platform"
	"encoding/json"
	"net/http"
	"time"
)

type pantryGroup struct {
	FoodID           string      `json:"foodId"`
	Name             string      `json:"name"`
	ImageObjectID    *string     `json:"imageObjectId,omitempty"`
	Dimension        string      `json:"dimension"`
	BaseQuantity     json.Number `json:"baseQuantity"`
	NearestExpiresOn string      `json:"nearestExpiresOn"`
	LatestIntakeAt   time.Time   `json:"latestIntakeAt"`
	ExpiryState      string      `json:"expiryState"`
	LotCount         int         `json:"lotCount"`
	Locations        []string    `json:"locations"`
}

func (s *Service) summarizeLots(w http.ResponseWriter, r *http.Request) error {
	if err := s.member(r); err != nil {
		return err
	}
	query := r.URL.Query()
	sortMode := query.Get("sort")
	if len(query["sort"]) > 1 {
		return platform.Invalid("Cách sắp xếp không hợp lệ")
	}
	var key platform.PageKey
	var order, after string
	switch sortMode {
	case "", "expiry":
		key = platform.PageDate
		order = `nearest_expiry, food_id, dimension`
		after = `(nearest_expiry,food_id,dimension)>(NULLIF($11,'')::date,NULLIF($12,'')::uuid,$13)`
	case "name":
		key = platform.PageText
		order = `sort_name COLLATE "C", food_id, dimension`
		after = `(sort_name COLLATE "C",food_id,dimension)>($11::text COLLATE "C",NULLIF($12,'')::uuid,$13)`
	case "intake":
		key = platform.PageTime
		order = `latest_intake DESC, food_id, dimension`
		after = `latest_intake<NULLIF($11,'')::timestamptz OR (latest_intake=NULLIF($11,'')::timestamptz AND (food_id,dimension)>(NULLIF($12,'')::uuid,$13))`
	default:
		return platform.Invalid("Cách sắp xếp không hợp lệ")
	}
	page, err := platform.ReadPage(r, key, platform.PageUUID, platform.PageText)
	if err != nil {
		return err
	}
	ctx := r.Context()
	args, err := lotScopeArgs(r, s.db.Today(), s.reminderDays(ctx, s.db.Pool, platform.Current(r).UserID))
	if err != nil {
		return err
	}
	args = append(args, page.After[0], page.After[1], page.After[2], page.Limit+1)
	var rawGroups, rawFacets []byte
	err = s.db.Pool.QueryRow(ctx, `WITH scoped AS (
 SELECT l.food_id, f.name, l.dimension, l.base_remaining, l.storage_location, l.expires_on, l.created_at,
 f.category_id, `+expirySQL+` AS expiry`+lotScopeSQL+`
), groups AS (
 SELECT food_id, name, lower(name) AS sort_name, dimension, trim_scale(sum(base_remaining)) AS quantity,
 min(expires_on) AS nearest_expiry, max(created_at) AS latest_intake, count(*) AS lot_count,
 array_agg(DISTINCT storage_location ORDER BY storage_location) AS locations
 FROM scoped GROUP BY food_id, name, dimension
), page AS (
 SELECT * FROM groups WHERE $12='' OR (`+after+`) ORDER BY `+order+` LIMIT $14
), facet_rows AS (
 SELECT storage_location AS location, expiry, category_id, count(*) AS count FROM scoped GROUP BY 1,2,3
)
SELECT (SELECT COALESCE(jsonb_agg(jsonb_build_object(
 'foodId',food_id,'name',name,'sortName',sort_name,'dimension',dimension,'baseQuantity',quantity,
 'nearestExpiresOn',to_char(nearest_expiry,'YYYY-MM-DD'),'latestIntakeAt',latest_intake,
 'expiryState',CASE WHEN nearest_expiry<$5::date THEN 'expired' WHEN nearest_expiry<=$5::date+$6::int THEN 'expiring' ELSE 'fresh' END,
 'lotCount',lot_count,'locations',locations,
 'imageObjectId',(SELECT o.id FROM media.objects o WHERE o.purpose='food' AND o.target_id=page.food_id AND o.status='ready' ORDER BY o.completed_at DESC,o.id DESC LIMIT 1)) ORDER BY `+order+`),'[]'::jsonb) FROM page),
 (SELECT COALESCE(jsonb_agg(to_jsonb(facet_rows)),'[]'::jsonb) FROM facet_rows)`, args...).Scan(&rawGroups, &rawFacets)
	if err != nil {
		return err
	}
	var rows []struct {
		pantryGroup
		SortName string `json:"sortName"`
	}
	if err = json.Unmarshal(rawGroups, &rows); err != nil {
		return err
	}
	var facetRows []lotFacet
	if err = json.Unmarshal(rawFacets, &facetRows); err != nil {
		return err
	}
	facets := newLotFacets()
	for _, row := range facetRows {
		facets.add(row)
	}
	next := ""
	if len(rows) > page.Limit {
		rows = rows[:page.Limit]
		last := rows[len(rows)-1]
		value := last.NearestExpiresOn
		switch sortMode {
		case "name":
			value = last.SortName
		case "intake":
			value = last.LatestIntakeAt.UTC().Format(time.RFC3339Nano)
		}
		next = page.Next(value, last.FoodID, last.Dimension)
	}
	groups := make([]pantryGroup, 0, len(rows))
	for _, row := range rows {
		row.LatestIntakeAt = row.LatestIntakeAt.UTC()
		groups = append(groups, row.pantryGroup)
	}
	platform.WritePage(w, map[string]any{"groups": groups, "facets": facets, "nextCursor": next}, next, s.db.Clock.Now())
	return nil
}
