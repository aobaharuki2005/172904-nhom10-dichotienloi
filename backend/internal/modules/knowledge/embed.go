// Package knowledge provides a small retrieval-augmented guidance corpus for
// cooking suggestions: embedded Vietnamese documents, deterministic local
// embeddings, optional Gemini embeddings and an optional Qdrant index.
package knowledge

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"hash/fnv"
	"io"
	"math"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// EmbedDimension is the fixed vector size shared by local and hosted embeddings.
const EmbedDimension = 768

const maxEmbedBatch = 64

var (
	ErrEmbedUnavailable = errors.New("knowledge embedding unavailable")
	embedKeyPattern     = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$`)
)

// Embedder converts texts into dense vectors of a fixed size.
type Embedder interface {
	Model() string
	Dims() int
	Embed(ctx context.Context, texts []string) ([][]float32, error)
}

// Fold normalizes Vietnamese text for matching: lower-case and strip diacritics.
func Fold(text string) string {
	text = strings.ToLower(text)
	return viFold.Replace(text)
}

var viFold = func() *strings.Replacer {
	groups := map[string]string{
		"a": "àáảãạăằắẳẵặâầấẩẫậ",
		"e": "èéẻẽẹêềếểễệ",
		"i": "ìíỉĩị",
		"o": "òóỏõọôồốổỗộơờớởỡợ",
		"u": "ùúủũụưừứửữự",
		"y": "ỳýỷỹỵ",
		"d": "đ",
	}
	var pairs []string
	for base, chars := range groups {
		for _, r := range chars {
			pairs = append(pairs, string(r), base)
		}
	}
	return strings.NewReplacer(pairs...)
}()

// Tokens returns folded alphanumeric words, skipping combining marks.
func Tokens(text string) []string {
	folded := Fold(text)
	out := []string{}
	var b strings.Builder
	flush := func() {
		if b.Len() > 0 {
			out = append(out, b.String())
			b.Reset()
		}
	}
	for _, r := range folded {
		switch {
		case unicode.Is(unicode.Mn, r):
			continue
		case unicode.IsLetter(r) || unicode.IsDigit(r):
			b.WriteRune(r)
		default:
			flush()
		}
	}
	flush()
	return out
}

// LocalEmbedder is a deterministic feature-hashing embedder that needs no
// network or model files. It preserves lexical overlap for Vietnamese text.
type LocalEmbedder struct {
	dims int
}

func NewLocalEmbedder() *LocalEmbedder { return &LocalEmbedder{dims: EmbedDimension} }
func (*LocalEmbedder) Model() string   { return "local-hash-v1" }
func (e *LocalEmbedder) Dims() int     { return e.dims }

func addFeature(v []float32, feature string, weight float64) {
	h := fnv.New64a()
	_, _ = h.Write([]byte(feature))
	sum := h.Sum64()
	idx := int(sum % uint64(len(v)))
	sign := float32(1)
	if sum&(1<<63) != 0 {
		sign = -1
	}
	v[idx] += sign * float32(weight)
}

func (e *LocalEmbedder) Embed(_ context.Context, texts []string) ([][]float32, error) {
	out := make([][]float32, len(texts))
	for i, text := range texts {
		vec := make([]float32, e.dims)
		tokens := Tokens(text)
		for j, token := range tokens {
			addFeature(vec, "w:"+token, 1)
			if j > 0 {
				addFeature(vec, "b:"+tokens[j-1]+"_"+token, 0.6)
			}
			if len([]rune(token)) >= 3 {
				padded := " " + token + " "
				runes := []rune(padded)
				for k := 0; k+3 <= len(runes); k++ {
					addFeature(vec, "t:"+string(runes[k:k+3]), 0.25)
				}
			}
		}
		var norm float64
		for _, x := range vec {
			norm += float64(x) * float64(x)
		}
		if norm > 0 {
			inv := float32(1 / math.Sqrt(norm))
			for k := range vec {
				vec[k] *= inv
			}
		}
		out[i] = vec
	}
	return out, nil
}

// GeminiEmbedder calls the Gemini embedding endpoint in bounded batches.
type GeminiEmbedder struct {
	client   *http.Client
	endpoint string
	key      string
	model    string
	dims     int
}

func NewGeminiEmbedder(apiKey, model string, client *http.Client, baseURL string) (*GeminiEmbedder, error) {
	if len(apiKey) < 1 || len(apiKey) > 4096 || !embedKeyPattern.MatchString(model) {
		return nil, ErrEmbedUnavailable
	}
	for _, c := range apiKey {
		if c < 33 || c > 126 {
			return nil, ErrEmbedUnavailable
		}
	}
	if baseURL == "" {
		baseURL = "https://generativelanguage.googleapis.com/v1beta/"
	}
	u, err := url.Parse(baseURL)
	if err != nil || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return nil, ErrEmbedUnavailable
	}
	loopback := u.Hostname() == "localhost"
	if ip := net.ParseIP(u.Hostname()); ip != nil {
		loopback = ip.IsLoopback()
	}
	if u.Scheme != "https" && (u.Scheme != "http" || !loopback) {
		return nil, ErrEmbedUnavailable
	}
	bounded := &http.Client{Timeout: 20 * time.Second}
	if client != nil {
		copyClient := *client
		bounded = &copyClient
		if bounded.Timeout == 0 || bounded.Timeout > 20*time.Second {
			bounded.Timeout = 20 * time.Second
		}
	}
	bounded.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	return &GeminiEmbedder{
		client:   bounded,
		endpoint: strings.TrimRight(baseURL, "/") + "/models/" + model + ":batchEmbedContents",
		key:      apiKey,
		model:    model,
		dims:     EmbedDimension,
	}, nil
}

func (e *GeminiEmbedder) Model() string { return e.model }
func (e *GeminiEmbedder) Dims() int     { return e.dims }

type geminiPart struct {
	Text string `json:"text"`
}

type geminiContent struct {
	Parts []geminiPart `json:"parts"`
}

type geminiEmbedItem struct {
	Model                string        `json:"model"`
	Content              geminiContent `json:"content"`
	OutputDimensionality int           `json:"outputDimensionality,omitempty"`
}

type geminiEmbedRequest struct {
	Requests []geminiEmbedItem `json:"requests"`
}

func (e *GeminiEmbedder) Embed(ctx context.Context, texts []string) ([][]float32, error) {
	out := make([][]float32, 0, len(texts))
	for start := 0; start < len(texts); start += maxEmbedBatch {
		end := min(start+maxEmbedBatch, len(texts))
		batch := texts[start:end]
		var req geminiEmbedRequest
		for _, text := range batch {
			req.Requests = append(req.Requests, geminiEmbedItem{
				Model:                "models/" + e.model,
				Content:              geminiContent{Parts: []geminiPart{{Text: text}}},
				OutputDimensionality: e.dims,
			})
		}
		body, err := json.Marshal(req)
		if err != nil {
			return nil, ErrEmbedUnavailable
		}
		callCtx, cancel := context.WithTimeout(ctx, 20*time.Second)
		httpReq, err := http.NewRequestWithContext(callCtx, http.MethodPost, e.endpoint, bytes.NewReader(body))
		if err != nil {
			cancel()
			return nil, ErrEmbedUnavailable
		}
		httpReq.Header.Set("Content-Type", "application/json")
		httpReq.Header.Set("x-goog-api-key", e.key)
		res, err := e.client.Do(httpReq)
		if err != nil {
			cancel()
			return nil, ErrEmbedUnavailable
		}
		var parsed struct {
			Embeddings []struct {
				Values []float32 `json:"values"`
			} `json:"embeddings"`
		}
		decodeErr := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&parsed)
		_ = res.Body.Close()
		cancel()
		if res.StatusCode != http.StatusOK || decodeErr != nil || len(parsed.Embeddings) != len(batch) {
			return nil, ErrEmbedUnavailable
		}
		for _, embedding := range parsed.Embeddings {
			if len(embedding.Values) != e.dims {
				return nil, ErrEmbedUnavailable
			}
			for _, value := range embedding.Values {
				if math.IsNaN(float64(value)) || math.IsInf(float64(value), 0) {
					return nil, ErrEmbedUnavailable
				}
			}
			out = append(out, embedding.Values)
		}
	}
	return out, nil
}

func validText(text string) bool {
	return utf8.ValidString(text) && strings.TrimSpace(text) != ""
}
