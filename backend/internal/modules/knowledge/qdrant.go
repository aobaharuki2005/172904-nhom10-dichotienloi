package knowledge

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

var ErrQdrantUnavailable = errors.New("knowledge vector store unavailable")

// QdrantClient is a minimal REST client for a single Qdrant collection.
type QdrantClient struct {
	client     *http.Client
	baseURL    string
	collection string
	apiKey     string
}

func NewQdrantClient(rawURL, collection, apiKey string, client *http.Client) (*QdrantClient, error) {
	if rawURL == "" {
		return nil, nil
	}
	u, err := url.Parse(rawURL)
	if err != nil || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || (u.Scheme != "http" && u.Scheme != "https") {
		return nil, errors.New("invalid QDRANT_URL")
	}
	if collection == "" {
		collection = "dicho_knowledge"
	}
	if len(collection) > 64 || strings.ContainsAny(collection, "/?#") {
		return nil, errors.New("invalid QDRANT_COLLECTION")
	}
	bounded := &http.Client{Timeout: 5 * time.Second}
	if client != nil {
		copied := *client
		bounded = &copied
	}
	return &QdrantClient{client: bounded, baseURL: strings.TrimRight(rawURL, "/"), collection: collection, apiKey: apiKey}, nil
}

func (q *QdrantClient) Collection() string { return q.collection }

func (q *QdrantClient) do(ctx context.Context, method, path string, body any, out any) error {
	var reader io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			return ErrQdrantUnavailable
		}
		reader = bytes.NewReader(raw)
	}
	callCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(callCtx, method, q.baseURL+path, reader)
	if err != nil {
		return ErrQdrantUnavailable
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if q.apiKey != "" {
		req.Header.Set("api-key", q.apiKey)
	}
	res, err := q.client.Do(req)
	if err != nil {
		return ErrQdrantUnavailable
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 64<<10))
		if res.StatusCode == http.StatusConflict {
			return nil
		}
		return ErrQdrantUnavailable
	}
	if out != nil {
		if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(out); err != nil {
			return ErrQdrantUnavailable
		}
	}
	return nil
}

func (q *QdrantClient) Ensure(ctx context.Context, dims int) error {
	if dims <= 0 || dims > 4096 {
		return ErrQdrantUnavailable
	}
	return q.do(ctx, http.MethodPut, "/collections/"+q.collection, map[string]any{
		"vectors": map[string]any{"size": dims, "distance": "Cosine"},
	}, nil)
}

type qdrantPoint struct {
	ID      string         `json:"id"`
	Vector  []float32      `json:"vector"`
	Payload map[string]any `json:"payload"`
}

func (q *QdrantClient) Upsert(ctx context.Context, points []qdrantPoint) error {
	if len(points) == 0 {
		return nil
	}
	return q.do(ctx, http.MethodPut, "/collections/"+q.collection+"/points?wait=true", map[string]any{"points": points}, nil)
}

type qdrantHit struct {
	ID      string         `json:"id"`
	Score   float64        `json:"score"`
	Payload map[string]any `json:"payload"`
}

func (q *QdrantClient) Search(ctx context.Context, vector []float32, limit int) ([]qdrantHit, error) {
	if len(vector) == 0 || limit < 1 {
		return nil, ErrQdrantUnavailable
	}
	var resp struct {
		Result []qdrantHit `json:"result"`
	}
	if err := q.do(ctx, http.MethodPost, "/collections/"+q.collection+"/points/search", map[string]any{
		"vector":       vector,
		"limit":        limit,
		"with_payload": true,
	}, &resp); err != nil {
		return nil, err
	}
	return resp.Result, nil
}
