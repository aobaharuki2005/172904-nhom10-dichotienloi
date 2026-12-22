package mealai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"
)

type gemini struct {
	client        *http.Client
	endpoint, key string
}

func NewGemini(apiKey, model string, client *http.Client, baseURL string) (Provider, error) {
	if baseURL == "" {
		baseURL = "https://generativelanguage.googleapis.com/v1beta/"
	}
	bounded, err := providerHTTP(apiKey, model, client, baseURL)
	if err != nil {
		return nil, err
	}
	return &gemini{client: bounded, endpoint: strings.TrimRight(baseURL, "/") + "/models/" + model + ":generateContent", key: apiKey}, nil
}

type geminiPart struct {
	Text    string `json:"text"`
	Thought bool   `json:"thought,omitempty"`
}

type geminiContent struct {
	Parts []geminiPart `json:"parts"`
}

func (p *gemini) Recommend(ctx context.Context, prompt Prompt) ([]Choice, error) {
	if err := validatePrompt(prompt); err != nil {
		return nil, err
	}
	text, err := p.generate(ctx, mealInstructions, prompt, choiceSchema(prompt))
	if err != nil {
		return nil, err
	}
	return decodeChoices(prompt, text)
}

func (p *gemini) Chat(ctx context.Context, prompt ChatPrompt) (ChatAnswer, error) {
	text, err := p.generate(ctx, chatInstructions, prompt, chatSchema(prompt))
	if err != nil {
		return ChatAnswer{}, err
	}
	return decodeChat(prompt, text)
}

func (p *gemini) generate(ctx context.Context, instructions string, input any, schema map[string]any) (string, error) {
	data, err := json.Marshal(input)
	if err != nil {
		return "", ErrRejected
	}
	body, err := json.Marshal(map[string]any{
		"systemInstruction": geminiContent{Parts: []geminiPart{{Text: instructions}}},
		"contents":          []geminiContent{{Parts: []geminiPart{{Text: string(data)}}}},
		"generationConfig": map[string]any{
			"responseMimeType":   "application/json",
			"responseJsonSchema": schema,
			"maxOutputTokens":    4096,
		},
	})
	if err != nil {
		return "", ErrRejected
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, p.endpoint, bytes.NewReader(body))
	if err != nil {
		return "", ErrRejected
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", p.key)
	res, err := p.client.Do(req)
	if err != nil {
		switch {
		case ctx.Err() != nil:
			return "", errors.Join(ErrUnavailable, ctx.Err())
		case errors.Is(err, ErrRejected):
			return "", ErrRejected
		case errors.Is(err, ErrInvalidResponse):
			return "", ErrInvalidResponse
		default:
			return "", ErrUnavailable
		}
	}
	defer res.Body.Close()
	switch {
	case res.StatusCode == 408 || res.StatusCode == 429 || res.StatusCode >= 500:
		return "", ErrUnavailable
	case res.StatusCode != 200:
		slog.WarnContext(ctx, "Gemini rejected request", "status", res.StatusCode, "reason", geminiStatus(res.Body))
		return "", ErrRejected
	}
	var result struct {
		Candidates []struct {
			Content      geminiContent `json:"content"`
			FinishReason string        `json:"finishReason"`
		} `json:"candidates"`
	}
	decoder := json.NewDecoder(res.Body)
	if decoder.Decode(&result) != nil || decoder.Decode(new(any)) != io.EOF ||
		len(result.Candidates) != 1 || result.Candidates[0].FinishReason != "STOP" {
		return "", ErrInvalidResponse
	}
	var text strings.Builder
	for _, part := range result.Candidates[0].Content.Parts {
		if !part.Thought {
			text.WriteString(part.Text)
		}
	}
	return text.String(), nil
}

// geminiStatus chỉ lấy mã trạng thái chuẩn của Google, không ghi thông điệp hay dữ liệu gửi đi.
func geminiStatus(body io.Reader) string {
	var failure struct {
		Error struct {
			Status string `json:"status"`
		} `json:"error"`
	}
	if json.NewDecoder(body).Decode(&failure) != nil {
		return ""
	}
	for _, c := range failure.Error.Status {
		if c != '_' && (c < 'A' || c > 'Z') {
			return ""
		}
	}
	return failure.Error.Status
}
