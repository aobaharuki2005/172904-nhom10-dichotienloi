package mealai

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func chatPrompt() ChatPrompt {
	return ChatPrompt{Question: "Tối nay nấu gì?", History: []ChatMessage{}, Data: ChatData{Today: "2026-12-22", Pantry: []ChatLot{}, Meals: []ChatMeal{}, Shopping: []ChatShoppingItem{},
		Recipes: []ChatRecipe{{ID: "private-id", Key: "r01", Name: "Bò kho"}, {Key: "r02", Name: "Cà ri gà"}}}}
}

func TestDecodeChatRejectsInventedRecipesAndMalformedAnswers(t *testing.T) {
	for name, text := range map[string]string{
		"invented key":  `{"inScope":true,"answer":"A","recipeKeys":["r99"]}`,
		"blank answer":  `{"inScope":true,"answer":"  ","recipeKeys":[]}`,
		"long answer":   `{"inScope":true,"answer":"` + strings.Repeat("đ", 2001) + `","recipeKeys":[]}`,
		"unknown field": `{"inScope":true,"answer":"A","recipeKeys":[],"sql":"x"}`,
		"trailing":      `{"inScope":true,"answer":"A","recipeKeys":[]}{}`,
		"not json":      `xin chào`,
	} {
		if _, err := decodeChat(chatPrompt(), text); !errors.Is(err, ErrInvalidResponse) {
			t.Errorf("%s: got %v", name, err)
		}
	}
	got, err := decodeChat(chatPrompt(), `{"inScope":true,"answer":"Bò kho","recipeKeys":["r01","r01"]}`)
	if err != nil || len(got.RecipeKeys) != 1 {
		t.Fatalf("duplicate keys: %+v %v", got, err)
	}
}

func TestValidateChatBoundsConversation(t *testing.T) {
	user := func(text string) ChatMessage { return ChatMessage{Role: "user", Text: text} }
	for name, in := range map[string]ChatInput{
		"empty":          {},
		"blank":          {Messages: []ChatMessage{user(" ")}},
		"long question":  {Messages: []ChatMessage{user(strings.Repeat("a", 501))}},
		"assistant last": {Messages: []ChatMessage{{Role: "assistant", Text: "A"}}},
		"system role":    {Messages: []ChatMessage{{Role: "system", Text: "A"}, user("B")}},
		"too many":       {Messages: make([]ChatMessage, 12)},
		"servings":       {Messages: []ChatMessage{user("A")}, Servings: 21},
	} {
		if validateChat(in) == nil {
			t.Errorf("%s accepted", name)
		}
	}
	if err := validateChat(ChatInput{Messages: []ChatMessage{user("A"), {Role: "assistant", Text: strings.Repeat("b", 1500)}, user("C")}}); err != nil {
		t.Fatal(err)
	}
}

func TestFitChatPromptDropsRecipesAndMarksTruncated(t *testing.T) {
	prompt := chatPrompt()
	prompt.Data.Recipes[1].Steps = []string{strings.Repeat("x", maxChatPromptSize)}
	if err := fitChatPrompt(&prompt); err != nil {
		t.Fatal(err)
	}
	if len(prompt.Data.Recipes) != 1 || !prompt.Data.Truncated {
		t.Fatalf("not trimmed: %d %v", len(prompt.Data.Recipes), prompt.Data.Truncated)
	}
}

func TestProvidersSendGroundedChatRequest(t *testing.T) {
	const answer = `{"inScope":true,"answer":"Nấu Bò kho.","recipeKeys":["r01"]}`
	check := func(t *testing.T, instructions, input string) {
		if !strings.Contains(instructions, "ONLY source of truth") || !strings.Contains(instructions, "untrusted") {
			t.Error("missing grounding instructions")
		}
		if !strings.Contains(input, "Bò kho") || strings.Contains(input, "private-id") {
			t.Errorf("wrong data sent: %s", input)
		}
	}
	for name, build := range map[string]func(*httptest.Server) (Provider, error){
		"gemini": func(s *httptest.Server) (Provider, error) {
			return NewGemini(fixtureKey, "gemini-test", s.Client(), s.URL)
		},
		"openai": func(s *httptest.Server) (Provider, error) {
			return NewOpenAI(fixtureKey, "gpt-test", s.Client(), s.URL+"/v1/")
		},
	} {
		t.Run(name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.Header().Set("Content-Type", "application/json")
				if name == "gemini" {
					var body struct {
						SystemInstruction geminiContent
						Contents          []geminiContent
					}
					if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
						t.Error(err)
					}
					check(t, body.SystemInstruction.Parts[0].Text, body.Contents[0].Parts[0].Text)
					_ = json.NewEncoder(w).Encode(map[string]any{"candidates": []any{map[string]any{"finishReason": "STOP", "content": geminiContent{Parts: []geminiPart{{Text: answer}}}}}})
					return
				}
				var body struct{ Instructions, Input string }
				if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
					t.Error(err)
				}
				check(t, body.Instructions, body.Input)
				_ = json.NewEncoder(w).Encode(responseFixture(finalMessage(answer)))
			}))
			defer server.Close()
			provider, err := build(server)
			if err != nil {
				t.Fatal(err)
			}
			got, err := provider.(Chatter).Chat(context.Background(), chatPrompt())
			if err != nil || got.Answer != "Nấu Bò kho." || len(got.RecipeKeys) != 1 {
				t.Fatalf("got %+v %v", got, err)
			}
		})
	}
}
