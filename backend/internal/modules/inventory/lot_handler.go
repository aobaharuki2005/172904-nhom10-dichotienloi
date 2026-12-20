package inventory

import (
	"dicho/internal/platform"
	"net/http"
	"strconv"
)

// lotHandler là controller HTTP của lô thực phẩm: đọc yêu cầu, gọi lotService, ghi phản hồi.
type lotHandler struct{ lots *lotService }

func (h lotHandler) register(m *http.ServeMux, base string) {
	m.HandleFunc("POST "+base+"/lots", platform.Handle(h.create))
	m.HandleFunc("GET "+base+"/lots/{lotId}", platform.Handle(h.get))
	m.HandleFunc("PATCH "+base+"/lots/{lotId}", platform.Handle(h.patch))
	m.HandleFunc("POST "+base+"/lots/{lotId}/consume", platform.Handle(h.consume))
	m.HandleFunc("POST "+base+"/lots/{lotId}/discard", platform.Handle(h.discard))
}

func (h lotHandler) create(w http.ResponseWriter, r *http.Request) error {
	var c LotInput
	if err := platform.Decode(r, &c); err != nil {
		return err
	}
	out, err := h.lots.CreateLot(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, c)
	if err != nil {
		return err
	}
	platform.Write(w, 201, out)
	return nil
}

func (h lotHandler) get(w http.ResponseWriter, r *http.Request) error {
	page, err := platform.ReadPage(r, platform.PageTime, platform.PageUUID)
	if err != nil {
		return err
	}
	detail, err := h.lots.GetLot(r.Context(), platform.Current(r), r.PathValue("sid"), r.PathValue("lotId"), page)
	if err != nil {
		return err
	}
	writeETag(w, detail.Lot.Version)
	platform.WritePage(w, struct {
		Lot
		Movements []Movement `json:"movements"`
	}{detail.Lot, detail.Movements}, detail.Next, h.lots.db.Clock.Now())
	return nil
}

func (h lotHandler) patch(w http.ResponseWriter, r *http.Request) error {
	var c lotPatch
	if err := platform.Decode(r, &c); err != nil {
		return err
	}
	if err := c.normalize(); err != nil {
		return err
	}
	version, err := parseIfMatch(r.Header.Get("If-Match"))
	if err != nil {
		return err
	}
	lot, overwritten, err := h.lots.UpdateLot(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, r.PathValue("lotId"), version, c)
	if err != nil {
		return err
	}
	writeETag(w, lot.Version)
	platform.Write(w, 200, struct {
		Lot
		OverwrittenFields []string `json:"overwrittenFields"`
	}{lot, overwritten})
	return nil
}

func (h lotHandler) consume(w http.ResponseWriter, r *http.Request) error {
	var c consumeCommand
	if err := platform.Decode(r, &c); err != nil {
		return err
	}
	food, err := h.lots.ConsumeLot(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, r.PathValue("lotId"), c)
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"foodId": food})
	return nil
}

func (h lotHandler) discard(w http.ResponseWriter, r *http.Request) error {
	var c discardCommand
	if err := platform.Decode(r, &c); err != nil {
		return err
	}
	remaining, wasteCost, err := h.lots.DiscardLot(r.Context(), r.PathValue("sid"), platform.Current(r).UserID, r.PathValue("lotId"), c)
	if err != nil {
		return err
	}
	platform.Write(w, 200, map[string]any{"remainingQuantity": remaining, "estimatedWasteCost": wasteCost})
	return nil
}

func writeETag(w http.ResponseWriter, version int64) {
	w.Header().Set("ETag", `"`+strconv.FormatInt(version, 10)+`"`)
}
