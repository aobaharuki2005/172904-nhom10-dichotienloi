package knowledge

import (
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"unicode/utf8"
)

//go:embed data/corpus.json data/finetune.jsonl
var dataFS embed.FS

const (
	maxChunkRunes = 420
	minChunkRunes = 40
)

// Document is one curated Vietnamese knowledge article.
type Document struct {
	Slug     string `json:"slug"`
	Title    string `json:"title"`
	Category string `json:"category"`
	Source   string `json:"source"`
	Content  string `json:"content"`
}

// Chunk is a bounded passage of a document that is embedded and retrieved.
type Chunk struct {
	Ordinal int
	Content string
}

// LoadCorpus reads and validates the embedded corpus.
func LoadCorpus() ([]Document, error) {
	raw, err := dataFS.ReadFile("data/corpus.json")
	if err != nil {
		return nil, err
	}
	return parseCorpus(raw)
}

func parseCorpus(raw []byte) ([]Document, error) {
	var docs []Document
	if err := json.Unmarshal(raw, &docs); err != nil {
		return nil, fmt.Errorf("invalid knowledge corpus: %w", err)
	}
	if len(docs) < 1 || len(docs) > 200 {
		return nil, errors.New("knowledge corpus must contain 1-200 documents")
	}
	seen := make(map[string]bool, len(docs))
	for i := range docs {
		doc := &docs[i]
		doc.Slug = strings.TrimSpace(doc.Slug)
		doc.Title = strings.TrimSpace(doc.Title)
		doc.Category = strings.TrimSpace(doc.Category)
		doc.Source = strings.TrimSpace(doc.Source)
		doc.Content = strings.TrimSpace(doc.Content)
		if doc.Slug == "" || len(doc.Slug) > 80 || doc.Title == "" || len([]rune(doc.Title)) > 160 ||
			doc.Category == "" || len(doc.Category) > 60 || doc.Source == "" || len(doc.Source) > 120 {
			return nil, fmt.Errorf("invalid knowledge document metadata at index %d", i)
		}
		if !utf8.ValidString(doc.Content) || utf8.RuneCountInString(doc.Content) < minChunkRunes || utf8.RuneCountInString(doc.Content) > 20000 {
			return nil, fmt.Errorf("invalid knowledge document content at index %d", i)
		}
		if seen[doc.Slug] {
			return nil, fmt.Errorf("duplicate knowledge slug %q", doc.Slug)
		}
		seen[doc.Slug] = true
	}
	return docs, nil
}

// DocumentChecksum changes whenever searchable content or metadata changes.
func DocumentChecksum(doc Document) string {
	sum := sha256.New()
	for _, part := range []string{doc.Slug, doc.Title, doc.Category, doc.Source, doc.Content} {
		_, _ = fmt.Fprintf(sum, "%d:%s\n", len(part), part)
	}
	return hex.EncodeToString(sum.Sum(nil))
}

// deterministicID derives a stable UUID-like identifier from a natural key.
func deterministicID(namespace, key string) string {
	sum := sha256.Sum256([]byte("dicho:knowledge:" + namespace + ":" + key))
	b := sum[:16]
	b[6] = b[6]&0x0f | 0x50
	b[8] = b[8]&0x3f | 0x80
	h := hex.EncodeToString(b)
	return h[:8] + "-" + h[8:12] + "-" + h[12:16] + "-" + h[16:20] + "-" + h[20:32]
}

// SplitDocument breaks paragraphs into bounded chunks suitable for retrieval.
func SplitDocument(doc Document) []Chunk {
	chunks := []Chunk{}
	add := func(text string) {
		text = strings.TrimSpace(text)
		if utf8.RuneCountInString(text) == 0 {
			return
		}
		chunks = append(chunks, Chunk{Ordinal: len(chunks), Content: text})
	}
	for _, paragraph := range strings.Split(doc.Content, "\n\n") {
		paragraph = strings.TrimSpace(paragraph)
		if paragraph == "" {
			continue
		}
		if utf8.RuneCountInString(paragraph) <= maxChunkRunes {
			add(paragraph)
			continue
		}
		var current strings.Builder
		for _, sentence := range splitSentences(paragraph) {
			if current.Len() > 0 && utf8.RuneCountInString(current.String())+utf8.RuneCountInString(sentence) > maxChunkRunes {
				add(current.String())
				current.Reset()
			}
			if current.Len() > 0 {
				current.WriteString(" ")
			}
			current.WriteString(sentence)
		}
		add(current.String())
	}
	return chunks
}

func splitSentences(paragraph string) []string {
	out := []string{}
	var b strings.Builder
	for _, r := range paragraph {
		b.WriteRune(r)
		if r == '.' || r == '!' || r == '?' {
			if text := strings.TrimSpace(b.String()); text != "" {
				out = append(out, text)
			}
			b.Reset()
		}
	}
	if text := strings.TrimSpace(b.String()); text != "" {
		out = append(out, text)
	}
	return out
}

// FineTuneExample is one instruction/response pair in the JSONL dataset.
type FineTuneExample struct {
	Messages []FineTuneMessage `json:"messages"`
}

// FineTuneMessage follows the common chat fine-tuning JSONL shape.
type FineTuneMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}
