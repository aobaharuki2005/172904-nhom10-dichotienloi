package knowledge

import (
	"bytes"
	"encoding/json"
	"strings"
	"testing"
	"unicode/utf8"
)

func TestCorpusLoadsUniqueBoundedDocuments(t *testing.T) {
	docs, err := LoadCorpus()
	if err != nil {
		t.Fatal(err)
	}
	if len(docs) < 8 {
		t.Fatalf("expected a curated corpus, got %d documents", len(docs))
	}
	slugs := map[string]bool{}
	for _, doc := range docs {
		if slugs[doc.Slug] {
			t.Fatalf("duplicate slug %s", doc.Slug)
		}
		slugs[doc.Slug] = true
		chunks := SplitDocument(doc)
		if len(chunks) == 0 {
			t.Fatalf("document %s produced no chunks", doc.Slug)
		}
		total := 0
		for i, chunk := range chunks {
			if chunk.Ordinal != i {
				t.Fatalf("document %s chunk ordinal %d != %d", doc.Slug, chunk.Ordinal, i)
			}
			runes := utf8.RuneCountInString(chunk.Content)
			if runes == 0 || runes > maxChunkRunes {
				t.Fatalf("document %s chunk %d has %d runes", doc.Slug, i, runes)
			}
			total += runes
		}
		if total == 0 {
			t.Fatalf("document %s has no searchable text", doc.Slug)
		}
		if ids := deterministicID("document", doc.Slug); len(ids) != 36 || ids[14] != '5' || !strings.Contains("89ab", ids[19:20]) {
			t.Fatalf("deterministic id is not a stable UUIDv5 form: %s", ids)
		}
		if DocumentChecksum(doc) == DocumentChecksum(Document{Slug: doc.Slug, Title: doc.Title, Category: doc.Category, Source: doc.Source, Content: doc.Content + "!"}) {
			t.Fatal("checksum ignored content change")
		}
	}
}

func TestParseCorpusRejectsInvalidDocuments(t *testing.T) {
	good := `[{"slug":"a","title":"T","category":"c","source":"s","content":"` + strings.Repeat("nội dung ", 12) + `"}]`
	if docs, err := parseCorpus([]byte(good)); err != nil || len(docs) != 1 {
		t.Fatalf("valid corpus rejected: %v", err)
	}
	for name, raw := range map[string]string{
		"empty":     `[]`,
		"not json":  `{`,
		"short":     `[{"slug":"a","title":"T","category":"c","source":"s","content":"ngắn"}]`,
		"duplicate": `[{"slug":"a","title":"T","category":"c","source":"s","content":"` + strings.Repeat("nội dung ", 12) + `"},{"slug":"a","title":"T","category":"c","source":"s","content":"` + strings.Repeat("nội dung ", 12) + `"}]`,
		"slug":      `[{"slug":"","title":"T","category":"c","source":"s","content":"` + strings.Repeat("nội dung ", 12) + `"}]`,
	} {
		if _, err := parseCorpus([]byte(raw)); err == nil {
			t.Fatalf("%s corpus accepted", name)
		}
	}
}

func TestSplitDocumentBoundsLongParagraphs(t *testing.T) {
	doc := Document{Slug: "long", Title: "Dài", Category: "test", Source: "test", Content: strings.Repeat("Câu hướng dẫn nấu ăn an toàn và ngon miệng. ", 40)}
	chunks := SplitDocument(doc)
	if len(chunks) < 2 {
		t.Fatalf("long paragraph was not split: %d chunks", len(chunks))
	}
	for i, chunk := range chunks {
		if n := utf8.RuneCountInString(chunk.Content); n == 0 || n > maxChunkRunes {
			t.Fatalf("chunk %d has %d runes", i, n)
		}
		if !strings.HasSuffix(chunk.Content, ".") {
			t.Fatalf("chunk %d does not end at a sentence boundary: %q", i, chunk.Content)
		}
	}
}

func TestFineTuneDatasetIsValidChatJSONL(t *testing.T) {
	raw, err := dataFS.ReadFile("data/finetune.jsonl")
	if err != nil {
		t.Fatal(err)
	}
	lines := bytes.Split(bytes.TrimSpace(raw), []byte("\n"))
	if len(lines) < 30 {
		t.Fatalf("fine-tune dataset has only %d examples", len(lines))
	}
	seen := map[string]bool{}
	messages := 0
	for i, line := range lines {
		var example FineTuneExample
		if err := json.Unmarshal(line, &example); err != nil {
			t.Fatalf("line %d: %v", i+1, err)
		}
		if len(example.Messages) != 3 || example.Messages[0].Role != "system" || example.Messages[1].Role != "user" || example.Messages[2].Role != "assistant" {
			t.Fatalf("line %d has unexpected roles", i+1)
		}
		for _, message := range example.Messages {
			if !validText(message.Content) || utf8.RuneCountInString(message.Content) > 2000 {
				t.Fatalf("line %d has invalid message content", i+1)
			}
			if strings.Contains(strings.ToLower(message.Content), "api key") || strings.Contains(message.Content, "sk-") {
				t.Fatalf("line %d may contain credential-like text", i+1)
			}
		}
		if seen[example.Messages[1].Content] {
			t.Fatalf("line %d duplicates a user prompt", i+1)
		}
		seen[example.Messages[1].Content] = true
		messages += len(example.Messages)
	}
	if messages == 0 {
		t.Fatal("empty dataset")
	}
}
