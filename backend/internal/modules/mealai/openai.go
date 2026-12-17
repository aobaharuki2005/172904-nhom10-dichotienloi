package mealai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"time"

	"github.com/openai/openai-go/v3"
	"github.com/openai/openai-go/v3/option"
	"github.com/openai/openai-go/v3/responses"
	"github.com/openai/openai-go/v3/shared"
)

const maxProviderBody = 256 * 1024

var modelPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$`)

type openAI struct {
	service responses.ResponseService
	model   string
}

func providerHTTP(apiKey, model string, client *http.Client, baseURL string) (*http.Client, error) {
	if len(apiKey) < 1 || len(apiKey) > 4096 || !modelPattern.MatchString(model) {
		return nil, ErrRejected
	}
	for _, c := range apiKey {
		if c < 33 || c > 126 {
			return nil, ErrRejected
		}
	}
	u, err := url.Parse(baseURL)
	if err != nil || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || u.Opaque != "" {
		return nil, ErrRejected
	}
	loopback := u.Hostname() == "localhost"
	if ip := net.ParseIP(u.Hostname()); ip != nil {
		loopback = ip.IsLoopback()
	}
	if u.Scheme != "https" && (u.Scheme != "http" || !loopback) {
		return nil, ErrRejected
	}
	bounded := http.Client{Timeout: 20 * time.Second}
	if client != nil {
		bounded = *client
	}
	if bounded.Timeout == 0 || bounded.Timeout > 20*time.Second {
		bounded.Timeout = 20 * time.Second
	}
	bounded.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	transport := bounded.Transport
	if transport == nil {
		transport = http.DefaultTransport
	}
	bounded.Transport = boundedTransport{next: transport}
	return &bounded, nil
}

func NewOpenAI(apiKey, model string, client *http.Client, baseURL string) (Provider, error) {
	if baseURL == "" {
		baseURL = "https://api.openai.com/v1/"
	}
	bounded, err := providerHTTP(apiKey, model, client, baseURL)
	if err != nil {
		return nil, err
	}
	service := responses.NewResponseService(option.WithBaseURL(baseURL), option.WithAPIKey(apiKey), option.WithHTTPClient(bounded), option.WithMaxRetries(0))
	return &openAI{service: service, model: model}, nil
}

func (p *openAI) Recommend(ctx context.Context, prompt Prompt) ([]Choice, error) {
	if err := validatePrompt(prompt); err != nil {
		return nil, err
	}
	data, err := json.Marshal(prompt)
	if err != nil {
		return nil, ErrRejected
	}
	ctx, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	var raw *http.Response
	response, err := p.service.New(ctx, responses.ResponseNewParams{
		Model: shared.ResponsesModel(p.model), Store: openai.Bool(false), MaxOutputTokens: openai.Int(4096),
		Reasoning:    shared.ReasoningParam{Effort: shared.ReasoningEffortNone},
		Instructions: openai.String(mealInstructions),
		Input:        responses.ResponseNewParamsInputUnion{OfString: openai.String(string(data))},
		Text:         responses.ResponseTextConfigParam{Format: responses.ResponseFormatTextConfigUnionParam{OfJSONSchema: &responses.ResponseFormatTextJSONSchemaConfigParam{Name: "meal_recommendations", Strict: openai.Bool(true), Schema: choiceSchema(prompt)}}},
	}, option.WithResponseInto(&raw))
	if err != nil {
		if ctx.Err() != nil {
			return nil, errors.Join(ErrUnavailable, ctx.Err())
		}
		if errors.Is(err, ErrInvalidResponse) {
			return nil, ErrInvalidResponse
		}
		if errors.Is(err, ErrRejected) {
			return nil, ErrRejected
		}
		var apiErr *openai.Error
		if errors.As(err, &apiErr) {
			if apiErr.StatusCode == 408 || apiErr.StatusCode == 429 || apiErr.StatusCode >= 500 {
				return nil, ErrUnavailable
			}
			return nil, ErrRejected
		}
		if raw != nil && raw.StatusCode >= 200 && raw.StatusCode < 300 {
			return nil, ErrInvalidResponse
		}
		return nil, ErrUnavailable
	}
	if response == nil || response.Status != responses.ResponseStatusCompleted || response.Error.Code != "" || response.Error.Message != "" {
		return nil, ErrInvalidResponse
	}
	var text string
	for _, item := range response.Output {
		if item.Type == "reasoning" {
			continue
		}
		if item.Type != "message" {
			return nil, ErrInvalidResponse
		}
		message := item.AsMessage()
		if message.Phase == responses.ResponseOutputMessagePhaseCommentary {
			continue
		}
		if message.Phase != "" && message.Phase != responses.ResponseOutputMessagePhaseFinalAnswer || message.Status != responses.ResponseOutputMessageStatusCompleted {
			return nil, ErrInvalidResponse
		}
		for _, part := range message.Content {
			if part.Type != "output_text" || text != "" || part.Text == "" {
				return nil, ErrInvalidResponse
			}
			text = part.Text
		}
	}
	return decodeChoices(prompt, text)
}

type boundedTransport struct{ next http.RoundTripper }

func (t boundedTransport) RoundTrip(request *http.Request) (*http.Response, error) {
	response, err := t.next.RoundTrip(request)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	if response.StatusCode >= 300 && response.StatusCode < 400 {
		return nil, ErrRejected
	}
	data, err := io.ReadAll(io.LimitReader(response.Body, maxProviderBody+1))
	if err != nil {
		return nil, err
	}
	if len(data) > maxProviderBody {
		return nil, ErrInvalidResponse
	}
	response.Body = io.NopCloser(bytes.NewReader(data))
	return response, nil
}
