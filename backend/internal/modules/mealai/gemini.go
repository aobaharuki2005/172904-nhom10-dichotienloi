package mealai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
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
	data, err := json.Marshal(prompt)
	if err != nil {
		return nil, ErrRejected
	}
	body, err := json.Marshal(map[string]any{
		"systemInstruction": geminiContent{Parts: []geminiPart{{Text: mealInstructions}}},
		"contents":          []geminiContent{{Parts: []geminiPart{{Text: string(data)}}}},
		"generationConfig": map[string]any{
			"responseMimeType":   "application/json",
			"responseJsonSchema": choiceSchema(prompt),
			"maxOutputTokens":    4096,
		},
	})
	if err != nil {
		return nil, ErrRejected
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, p.endpoint, bytes.NewReader(body))
	if err != nil {
		return nil, ErrRejected
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", p.key)
	res, err := p.client.Do(req)
	if err != nil {
		switch {
		case ctx.Err() != nil:
			return nil, errors.Join(ErrUnavailable, ctx.Err())
		case errors.Is(err, ErrRejected):
			return nil, ErrRejected
		case errors.Is(err, ErrInvalidResponse):
			return nil, ErrInvalidResponse
		default:
			return nil, ErrUnavailable
		}
	}
	defer res.Body.Close()
	switch {
	case res.StatusCode == 408 || res.StatusCode == 429 || res.StatusCode >= 500:
		return nil, ErrUnavailable
	case res.StatusCode != 200:
		return nil, ErrRejected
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
		return nil, ErrInvalidResponse
	}
	var text strings.Builder
	for _, part := range result.Candidates[0].Content.Parts {
		if !part.Thought {
			text.WriteString(part.Text)
		}
	}
	return decodeChoices(prompt, text.String())
}
