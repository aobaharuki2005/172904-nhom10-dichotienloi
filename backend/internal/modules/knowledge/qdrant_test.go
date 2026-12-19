package knowledge

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestQdrantClientSpeaksRestContract(t *testing.T) {
	calls := []string{}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls = append(calls, r.Method+" "+r.URL.Path+"?"+r.URL.RawQuery)
		if r.Header.Get("api-key") != "fixture-qdrant-key" {
			t.Error("missing api key header")
		}
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodPut && r.URL.Path == "/collections/test_knowledge":
			var body struct {
				Vectors struct {
					Size     int    `json:"size"`
					Distance string `json:"distance"`
				} `json:"vectors"`
			}
			_ = json.NewDecoder(r.Body).Decode(&body)
			if body.Vectors.Size != 3 || body.Vectors.Distance != "Cosine" {
				t.Errorf("unexpected ensure body: %+v", body)
			}
			_, _ = w.Write([]byte(`{"result":true,"status":"ok"}`))
		case r.Method == http.MethodPut && r.URL.Path == "/collections/test_knowledge/points":
			if r.URL.Query().Get("wait") != "true" {
				t.Error("upsert is not synchronous")
			}
			var body struct {
				Points []qdrantPoint `json:"points"`
			}
			_ = json.NewDecoder(r.Body).Decode(&body)
			if len(body.Points) != 1 || body.Points[0].ID != "c1" || len(body.Points[0].Vector) != 3 || body.Points[0].Payload["slug"] != "demo" {
				t.Errorf("unexpected points: %+v", body)
			}
			_, _ = w.Write([]byte(`{"result":true,"status":"ok"}`))
		case r.Method == http.MethodPost && r.URL.Path == "/collections/test_knowledge/points/search":
			var body struct {
				Vector      []float32 `json:"vector"`
				Limit       int       `json:"limit"`
				WithPayload bool      `json:"with_payload"`
			}
			_ = json.NewDecoder(r.Body).Decode(&body)
			if len(body.Vector) != 3 || body.Limit != 2 || !body.WithPayload {
				t.Errorf("unexpected search body: %+v", body)
			}
			_, _ = w.Write([]byte(`{"result":[{"id":"c1","score":0.9,"payload":{"chunkId":"c1","slug":"demo","title":"Bảo quản","category":"bao-quan","source":"curated","content":"Nội dung"}}]}`))
		default:
			t.Errorf("unexpected call %s %s", r.Method, r.URL.String())
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer server.Close()
	client, err := NewQdrantClient(server.URL+"/", "test_knowledge", "fixture-qdrant-key", server.Client())
	if err != nil {
		t.Fatal(err)
	}
	if client.Collection() != "test_knowledge" {
		t.Fatal("collection not retained")
	}
	ctx := context.Background()
	if err := client.Ensure(ctx, 3); err != nil {
		t.Fatal(err)
	}
	if err := client.Upsert(ctx, []qdrantPoint{{ID: "c1", Vector: []float32{1, 0, 0}, Payload: map[string]any{"slug": "demo"}}}); err != nil {
		t.Fatal(err)
	}
	hits, err := client.Search(ctx, []float32{1, 0, 0}, 2)
	if err != nil {
		t.Fatal(err)
	}
	if len(hits) != 1 || hits[0].ID != "c1" || hits[0].Score != 0.9 || hits[0].Payload["slug"] != "demo" {
		t.Fatalf("unexpected hits: %+v", hits)
	}
	if len(calls) != 3 {
		t.Fatalf("expected 3 calls, got %v", calls)
	}
}

func TestQdrantClientValidationAndFailures(t *testing.T) {
	if client, err := NewQdrantClient("", "", "", nil); client != nil || err != nil {
		t.Fatal("empty Qdrant URL should disable the optional client")
	}
	for _, raw := range []string{"ftp://qdrant.test", "http://user:pass@qdrant.test", "http://qdrant.test/?x=1", "not a url"} {
		if _, err := NewQdrantClient(raw, "c", "", nil); err == nil {
			t.Fatalf("invalid URL accepted: %s", raw)
		}
	}
	if _, err := NewQdrantClient("http://qdrant.test", "bad/name", "", nil); err == nil {
		t.Fatal("invalid collection accepted")
	}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer server.Close()
	client, err := NewQdrantClient(server.URL, "c", "", server.Client())
	if err != nil {
		t.Fatal(err)
	}
	if err := client.Ensure(context.Background(), 3); !errors.Is(err, ErrQdrantUnavailable) {
		t.Fatalf("expected unavailable error, got %v", err)
	}
	if _, err := client.Search(context.Background(), []float32{1}, 1); !errors.Is(err, ErrQdrantUnavailable) {
		t.Fatalf("expected unavailable search error, got %v", err)
	}
}
