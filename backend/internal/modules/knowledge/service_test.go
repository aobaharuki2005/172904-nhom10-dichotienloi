package knowledge

import (
	"context"
	"errors"
	"strings"
	"testing"
	"unicode/utf8"

	"dicho/internal/platform"
)

func TestQueryAndLimitValidation(t *testing.T) {
	if _, err := normalizeQuery("   "); err == nil {
		t.Fatal("blank query accepted")
	}
	if _, err := normalizeQuery(strings.Repeat("á", maxQueryRunes+1)); err == nil {
		t.Fatal("overlong query accepted")
	}
	if got, err := normalizeQuery("  bảo quản thực phẩm  "); err != nil || got != "bảo quản thực phẩm" {
		t.Fatalf("query normalization failed: %q %v", got, err)
	}
	if got, err := normalizeLimit(0); err != nil || got != defaultSearchLimit {
		t.Fatalf("default limit: %d %v", got, err)
	}
	for _, bad := range []int{-1, maxSearchLimit + 1} {
		if _, err := normalizeLimit(bad); err == nil {
			t.Fatalf("limit %d accepted", bad)
		}
	}
}

func TestHitFromPayloadRejectsIncompleteData(t *testing.T) {
	hit, ok := hitFromPayload(map[string]any{
		"chunkId": "c1", "slug": "demo", "title": "Tiêu đề", "category": "dinh-duong",
		"source": "curated", "content": "Nội dung", "ordinal": float64(0),
	}, 0.8)
	if !ok || hit.Slug != "demo" || hit.Score != 0.8 || hit.Content != "Nội dung" {
		t.Fatalf("valid payload rejected: %+v %v", hit, ok)
	}
	for _, payload := range []map[string]any{
		nil,
		{"slug": "demo"},
		{"content": "chỉ có nội dung"},
		{"slug": 1, "content": "sai kiểu"},
	} {
		if _, ok := hitFromPayload(payload, 1); ok {
			t.Fatalf("invalid payload accepted: %v", payload)
		}
	}
}

func TestScoringAndClipping(t *testing.T) {
	a := []float32{1, 0}
	if got := cosineSimilarity(a, []float32{1, 0}); got != 1 {
		t.Fatalf("cosine identical = %f", got)
	}
	if got := cosineSimilarity(a, []float32{0, 1}); got != 0 {
		t.Fatalf("cosine orthogonal = %f", got)
	}
	if got := cosineSimilarity(a, []float32{0, 0}); got != 0 {
		t.Fatalf("cosine zero vector = %f", got)
	}
	query := uniqueTokens("bảo quản cà chua")
	content := uniqueTokens("Bảo quản cà chua trong ngăn mát")
	if got := lexicalOverlap(query, content); got != 1 {
		t.Fatalf("lexical overlap = %f", got)
	}
	if got := lexicalOverlap(query, uniqueTokens("nướng bánh mì")); got != 0 {
		t.Fatalf("unrelated lexical overlap = %f", got)
	}
	if got := clipRunes("  một hai ba  ", 7); got != "một ha…" {
		t.Fatalf("clipRunes = %q", got)
	}
	if got := clipRunes("ngắn", 10); got != "ngắn" {
		t.Fatalf("short clipRunes = %q", got)
	}
}

func TestSearchAndGuidanceDegradeWithoutDatabase(t *testing.T) {
	service := New(nil, nil, nil)
	if service.Model() != "local-hash-v1" || service.QdrantCollection() != "" {
		t.Fatal("unexpected default service metadata")
	}
	if _, err := service.Search(context.Background(), "bảo quản", 5); err == nil {
		t.Fatal("search without database succeeded")
	} else {
		var pe *platform.Error
		if !errors.As(err, &pe) || pe.Status != 503 {
			t.Fatalf("expected 503 platform error, got %v", err)
		}
	}
	if guidance := service.Guidance(context.Background(), "bảo quản", 3); len(guidance) != 0 {
		t.Fatalf("guidance without database returned %v", guidance)
	}
	if _, err := service.Ingest(context.Background()); err == nil {
		t.Fatal("ingest without database succeeded")
	}
}

func TestSearchForMemberRejectsMalformedIDs(t *testing.T) {
	service := New(nil, nil, nil)
	if _, err := service.SearchForMember(context.Background(), "not-a-uuid", "also-bad", "q", 5); err == nil {
		t.Fatal("malformed IDs accepted")
	}
	if validUUID("00000000-0000-7000-8000-000000000001") != true || validUUID("00000000-0000-7000-8000-00000000000g") || validUUID("short") {
		t.Fatal("UUID validation is wrong")
	}
}

func TestGuidanceHonorsBounds(t *testing.T) {
	long := strings.Repeat("nội dung hữu ích ", 100)
	for i := 0; i < 8; i++ {
		item := "Tiêu đề: " + clipRunes(long, maxGuidanceRunes-utf8.RuneCountInString("Tiêu đề: "))
		if !validText(item) || utf8.RuneCountInString(item) > maxGuidanceRunes {
			t.Fatalf("guidance item %d exceeds bound: %d", i, utf8.RuneCountInString(item))
		}
	}
}
