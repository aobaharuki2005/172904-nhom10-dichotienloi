package knowledge

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"math"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

const (
	defaultSearchLimit = 5
	maxSearchLimit     = 20
	maxQueryRunes      = 200
	maxGuidanceRunes   = 600
	maxGuidanceItems   = 5
)

// Hit is one ranked passage returned by knowledge search.
type Hit struct {
	ChunkID  string  `json:"chunkId"`
	Slug     string  `json:"slug"`
	Title    string  `json:"title"`
	Category string  `json:"category"`
	Source   string  `json:"source"`
	Content  string  `json:"content"`
	Score    float64 `json:"score"`
}

// SearchResult is the public response of the knowledge search endpoint.
type SearchResult struct {
	Query string `json:"query"`
	Model string `json:"model"`
	Items []Hit  `json:"items"`
}

// Service ingests the curated corpus and retrieves grounded passages.
type Service struct {
	db       *platform.DB
	embedder Embedder
	qdrant   *QdrantClient
}

func New(db *platform.DB, embedder Embedder, qdrant *QdrantClient) *Service {
	if embedder == nil {
		embedder = NewLocalEmbedder()
	}
	return &Service{db: db, embedder: embedder, qdrant: qdrant}
}

func (s *Service) Model() string { return s.embedder.Model() }

// QdrantCollection reports the configured optional vector collection.
func (s *Service) QdrantCollection() string {
	if s.qdrant == nil {
		return ""
	}
	return s.qdrant.Collection()
}

type preparedDoc struct {
	doc      Document
	checksum string
	chunks   []Chunk
	vectors  [][]float32
}

// Ingest synchronizes the embedded corpus and embeddings into PostgreSQL and,
// when configured, Qdrant. Unchanged documents are skipped.
func (s *Service) Ingest(ctx context.Context) (int, error) {
	if s.db == nil || s.db.Pool == nil {
		return 0, errors.New("knowledge database unavailable")
	}
	docs, err := LoadCorpus()
	if err != nil {
		return 0, err
	}
	prepared := make([]preparedDoc, 0, len(docs))
	texts := []string{}
	for _, doc := range docs {
		checksum := DocumentChecksum(doc)
		var existing string
		err := s.db.Pool.QueryRow(ctx, "SELECT checksum FROM knowledge.documents WHERE slug=$1", doc.Slug).Scan(&existing)
		if err == nil && existing == checksum {
			continue
		}
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return 0, err
		}
		chunks := SplitDocument(doc)
		if len(chunks) == 0 {
			continue
		}
		prepared = append(prepared, preparedDoc{doc: doc, checksum: checksum, chunks: chunks})
		for _, chunk := range chunks {
			texts = append(texts, chunk.Content)
		}
	}
	if len(prepared) == 0 {
		return 0, nil
	}
	vectors, err := s.embedder.Embed(ctx, texts)
	if err != nil {
		return 0, err
	}
	if len(vectors) != len(texts) {
		return 0, ErrEmbedUnavailable
	}
	cursor := 0
	for i := range prepared {
		n := len(prepared[i].chunks)
		prepared[i].vectors = vectors[cursor : cursor+n]
		cursor += n
		for _, vec := range prepared[i].vectors {
			if len(vec) != s.embedder.Dims() {
				return 0, ErrEmbedUnavailable
			}
		}
	}
	points := []qdrantPoint{}
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock($1)", int64(478804)); err != nil {
			return err
		}
		for _, item := range prepared {
			doc := item.doc
			docID := deterministicID("document", doc.Slug)
			var id string
			if err := tx.QueryRow(ctx, `INSERT INTO knowledge.documents(id,slug,title,category,source,content,checksum,metadata)
				VALUES($1,$2,$3,$4,$5,$6,$7,'{}'::jsonb)
				ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title,category=EXCLUDED.category,source=EXCLUDED.source,
				 content=EXCLUDED.content,checksum=EXCLUDED.checksum,updated_at=now()
				RETURNING id::text`, docID, doc.Slug, doc.Title, doc.Category, doc.Source, doc.Content, item.checksum).Scan(&id); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, "DELETE FROM knowledge.chunks WHERE document_id=$1", id); err != nil {
				return err
			}
			for i, chunk := range item.chunks {
				chunkID := deterministicID("chunk", fmt.Sprintf("%s:%d", doc.Slug, chunk.Ordinal))
				if _, err := tx.Exec(ctx, "INSERT INTO knowledge.chunks(id,document_id,ordinal,content) VALUES($1,$2,$3,$4)", chunkID, id, chunk.Ordinal, chunk.Content); err != nil {
					return err
				}
				raw, err := json.Marshal(item.vectors[i])
				if err != nil {
					return err
				}
				if _, err := tx.Exec(ctx, "INSERT INTO knowledge.chunk_embeddings(chunk_id,model,dims,embedding) VALUES($1,$2,$3,$4::jsonb)", chunkID, s.embedder.Model(), len(item.vectors[i]), string(raw)); err != nil {
					return err
				}
				points = append(points, qdrantPoint{
					ID:     chunkID,
					Vector: item.vectors[i],
					Payload: map[string]any{
						"chunkId": chunkID, "slug": doc.Slug, "title": doc.Title, "category": doc.Category,
						"source": doc.Source, "content": chunk.Content, "ordinal": chunk.Ordinal,
					},
				})
			}
		}
		return nil
	})
	if err != nil {
		return 0, err
	}
	if s.qdrant != nil {
		if err = s.qdrant.Ensure(ctx, s.embedder.Dims()); err != nil {
			slog.Warn("knowledge qdrant ensure failed", "error", err)
		} else if err = s.qdrant.Upsert(ctx, points); err != nil {
			slog.Warn("knowledge qdrant upsert failed", "error", err)
		}
	}
	return len(prepared), nil
}

func normalizeQuery(query string) (string, error) {
	query = strings.TrimSpace(query)
	if query == "" || !utf8.ValidString(query) || utf8.RuneCountInString(query) > maxQueryRunes {
		return "", platform.Invalid("Câu hỏi từ 1–200 ký tự")
	}
	return query, nil
}

func normalizeLimit(limit int) (int, error) {
	if limit == 0 {
		return defaultSearchLimit, nil
	}
	if limit < 1 || limit > maxSearchLimit {
		return 0, platform.Invalid("Giới hạn kết quả từ 1–20")
	}
	return limit, nil
}

// Search retrieves the closest curated passages for a Vietnamese query.
func (s *Service) Search(ctx context.Context, query string, limit int) (SearchResult, error) {
	out := SearchResult{Model: s.embedder.Model(), Items: []Hit{}}
	clean, err := normalizeQuery(query)
	if err != nil {
		return out, err
	}
	limit, err = normalizeLimit(limit)
	if err != nil {
		return out, err
	}
	out.Query = clean
	if s.db == nil || s.db.Pool == nil {
		return out, platform.Err(503, 5003, "Dịch vụ tri thức chưa sẵn sàng")
	}
	vectors, err := s.embedder.Embed(ctx, []string{clean})
	if err != nil || len(vectors) != 1 || len(vectors[0]) != s.embedder.Dims() {
		return out, platform.Err(503, 5003, "Dịch vụ tri thức chưa sẵn sàng")
	}
	queryVector := vectors[0]
	if s.qdrant != nil {
		if hits, qerr := s.qdrant.Search(ctx, queryVector, limit); qerr == nil && len(hits) > 0 {
			items := make([]Hit, 0, len(hits))
			for _, h := range hits {
				hit, ok := hitFromPayload(h.Payload, h.Score)
				if !ok {
					continue
				}
				if hit.ChunkID == "" {
					hit.ChunkID = h.ID
				}
				items = append(items, hit)
			}
			if len(items) > 0 {
				out.Items = items
				return out, nil
			}
		}
	}
	items, err := s.searchPostgres(ctx, queryVector, clean, limit)
	if err != nil {
		return out, err
	}
	out.Items = items
	return out, nil
}

func hitFromPayload(payload map[string]any, score float64) (Hit, bool) {
	if payload == nil {
		return Hit{}, false
	}
	str := func(key string) string {
		value, _ := payload[key].(string)
		return value
	}
	hit := Hit{
		ChunkID: str("chunkId"), Slug: str("slug"), Title: str("title"),
		Category: str("category"), Source: str("source"), Content: str("content"), Score: score,
	}
	if hit.Slug == "" || hit.Content == "" {
		return Hit{}, false
	}
	return hit, true
}

func (s *Service) searchPostgres(ctx context.Context, queryVector []float32, query string, limit int) ([]Hit, error) {
	rows, err := s.db.Pool.Query(ctx, `SELECT c.id::text,d.slug,d.title,d.category,d.source,c.content,e.embedding::text
		FROM knowledge.chunks c
		JOIN knowledge.documents d ON d.id=c.document_id
		JOIN knowledge.chunk_embeddings e ON e.chunk_id=c.id AND e.model=$1`, s.embedder.Model())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	queryTokens := uniqueTokens(query)
	hits := []Hit{}
	for rows.Next() {
		var hit Hit
		var raw string
		if err := rows.Scan(&hit.ChunkID, &hit.Slug, &hit.Title, &hit.Category, &hit.Source, &hit.Content, &raw); err != nil {
			return nil, err
		}
		var vec []float32
		if err := json.Unmarshal([]byte(raw), &vec); err != nil || len(vec) != len(queryVector) {
			continue
		}
		cosine := cosineSimilarity(queryVector, vec)
		lexical := lexicalOverlap(queryTokens, uniqueTokens(hit.Content))
		hit.Score = 0.7*cosine + 0.3*lexical
		if hit.Score <= 0.05 {
			continue
		}
		hits = append(hits, hit)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	sort.SliceStable(hits, func(i, j int) bool {
		if hits[i].Score != hits[j].Score {
			return hits[i].Score > hits[j].Score
		}
		if hits[i].Slug != hits[j].Slug {
			return hits[i].Slug < hits[j].Slug
		}
		return hits[i].ChunkID < hits[j].ChunkID
	})
	if len(hits) > limit {
		hits = hits[:limit]
	}
	return hits, nil
}

func uniqueTokens(text string) map[string]bool {
	set := map[string]bool{}
	for _, token := range Tokens(text) {
		if utf8.RuneCountInString(token) >= 2 || (len(token) == 1 && token[0] >= '0' && token[0] <= '9') {
			set[token] = true
		}
	}
	return set
}

func lexicalOverlap(query, content map[string]bool) float64 {
	if len(query) == 0 {
		return 0
	}
	matched := 0
	for token := range query {
		if content[token] {
			matched++
		}
	}
	return float64(matched) / float64(len(query))
}

func cosineSimilarity(a, b []float32) float64 {
	var dot, na, nb float64
	for i := range a {
		x, y := float64(a[i]), float64(b[i])
		dot += x * y
		na += x * x
		nb += y * y
	}
	if na == 0 || nb == 0 {
		return 0
	}
	return dot / (math.Sqrt(na) * math.Sqrt(nb))
}

func clipRunes(text string, limit int) string {
	runes := []rune(strings.TrimSpace(text))
	if limit < 1 || len(runes) <= limit {
		return string(runes)
	}
	if limit == 1 {
		return string(runes[:1])
	}
	return string(runes[:limit-1]) + "…"
}

// Guidance returns bounded corpus snippets to add as reference context for a
// meal recommendation prompt. Failures degrade to no guidance.
func (s *Service) Guidance(ctx context.Context, query string, limit int) []string {
	if limit < 1 {
		limit = 3
	}
	if limit > maxGuidanceItems {
		limit = maxGuidanceItems
	}
	result, err := s.Search(ctx, query, limit)
	if err != nil {
		return nil
	}
	out := make([]string, 0, len(result.Items))
	for _, hit := range result.Items {
		prefix := hit.Title + ": "
		room := maxGuidanceRunes - utf8.RuneCountInString(prefix)
		if room < minChunkRunes {
			continue
		}
		snippet := clipRunes(hit.Content, room)
		item := prefix + snippet
		if !validText(item) || utf8.RuneCountInString(item) > maxGuidanceRunes {
			continue
		}
		out = append(out, item)
	}
	return out
}

// IngestTimeout bounds startup ingestion from a long-running hosted embedder.
func IngestTimeout() time.Duration { return 25 * time.Second }
