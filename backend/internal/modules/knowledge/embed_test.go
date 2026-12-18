package knowledge

import (
	"context"
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"
)

func TestFoldAndTokensNormalizeVietnamese(t *testing.T) {
	if got := Fold("Bảo Quản Thực Phẩm Đông Lạnh"); got != "bao quan thuc pham dong lanh" {
		t.Fatalf("Fold = %q", got)
	}
	if got := Tokens("Rửa rau củ, để ráo — 15 phút!"); !reflect.DeepEqual(got, []string{"rua", "rau", "cu", "de", "rao", "15", "phut"}) {
		t.Fatalf("Tokens = %v", got)
	}
}

func TestLocalEmbedderIsDeterministicAndRelevanceAware(t *testing.T) {
	e := NewLocalEmbedder()
	if e.Model() == "" || e.Dims() != EmbedDimension {
		t.Fatalf("unexpected local embedder metadata %q %d", e.Model(), e.Dims())
	}
	texts := []string{
		"Bảo quản thực phẩm trong tủ lạnh và tủ đông",
		"Mẹo nấu ăn và thay thế nguyên liệu linh hoạt",
		"Bảo quản thực phẩm trong tủ lạnh và tủ đông",
	}
	first, err := e.Embed(context.Background(), texts)
	if err != nil {
		t.Fatal(err)
	}
	second, err := e.Embed(context.Background(), texts)
	if err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(first, second) {
		t.Fatal("local embedding is not deterministic")
	}
	for i, vec := range first {
		if len(vec) != EmbedDimension {
			t.Fatalf("vector %d has %d dims", i, len(vec))
		}
		var norm float64
		for _, x := range vec {
			norm += float64(x) * float64(x)
		}
		if math.Abs(norm-1) > 1e-4 {
			t.Fatalf("vector %d is not normalized: %f", i, norm)
		}
	}
	query, err := e.Embed(context.Background(), []string{"bao quan thuc pham trong tu lanh"})
	if err != nil {
		t.Fatal(err)
	}
	relevant := cosineSimilarity(query[0], first[0])
	unrelated := cosineSimilarity(query[0], first[1])
	if relevant <= unrelated || relevant < 0.4 {
		t.Fatalf("relevance ranking failed: relevant=%f unrelated=%f", relevant, unrelated)
	}
}

func TestGeminiEmbedderPostsBoundedBatch(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.URL.Path != "/v1beta/models/gemini-embedding-001:batchEmbedContents" {
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
		}
		if r.Header.Get("x-goog-api-key") != "fixture-embedding-key" {
			t.Error("missing auth header")
		}
		var body struct {
			Requests []struct {
				Model                string `json:"model"`
				OutputDimensionality int    `json:"outputDimensionality"`
				Content              struct {
					Parts []struct {
						Text string `json:"text"`
					} `json:"parts"`
				} `json:"content"`
			} `json:"requests"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Error(err)
		}
		if len(body.Requests) != 2 {
			t.Errorf("expected 2 requests, got %d", len(body.Requests))
		}
		embeddings := []map[string]any{}
		for _, req := range body.Requests {
			if req.Model != "models/gemini-embedding-001" || req.OutputDimensionality != EmbedDimension || len(req.Content.Parts) != 1 || req.Content.Parts[0].Text == "" {
				t.Errorf("unexpected embedding request: %+v", req)
			}
			values := make([]float32, EmbedDimension)
			values[0] = 1
			embeddings = append(embeddings, map[string]any{"values": values})
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"embeddings": embeddings})
	}))
	defer server.Close()
	embedder, err := NewGeminiEmbedder("fixture-embedding-key", "gemini-embedding-001", server.Client(), server.URL+"/v1beta/")
	if err != nil {
		t.Fatal(err)
	}
	got, err := embedder.Embed(context.Background(), []string{"cà chua", "rau cải"})
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 || len(got[0]) != EmbedDimension || got[0][0] != 1 {
		t.Fatalf("unexpected embeddings: %d", len(got))
	}
}

func TestGeminiEmbedderRejectsUnsafeOrInvalidConfig(t *testing.T) {
	for _, tc := range []struct{ key, model, base string }{
		{"", "gemini-embedding-001", ""},
		{"fixture-key", "bad model", ""},
		{"fixture-key", "gemini-embedding-001", "http://embed.example.test/v1beta/"},
		{"fixture-key", "gemini-embedding-001", "https://user:pass@embed.example.test/v1beta/"},
		{"fixture-key", "gemini-embedding-001", "https://embed.example.test/v1beta/?key=1"},
	} {
		if _, err := NewGeminiEmbedder(tc.key, tc.model, nil, tc.base); err == nil {
			t.Fatalf("unsafe config accepted: %+v", tc)
		}
	}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"embeddings":[{"values":[1,2,3]}]}`))
	}))
	defer server.Close()
	embedder, err := NewGeminiEmbedder("fixture-key", "gemini-embedding-001", server.Client(), server.URL+"/v1beta/")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := embedder.Embed(context.Background(), []string{"cà chua"}); err == nil {
		t.Fatal("wrong embedding dimension accepted")
	}
	failing := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer failing.Close()
	embedder, err = NewGeminiEmbedder("fixture-key", "gemini-embedding-001", failing.Client(), failing.URL+"/v1beta/")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := embedder.Embed(context.Background(), []string{"cà chua"}); err == nil {
		t.Fatal("provider failure accepted")
	}
}
