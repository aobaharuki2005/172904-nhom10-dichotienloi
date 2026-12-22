//go:build integration

package mealai

import (
	"context"
	"dicho/api"
	"dicho/internal/apicontract"
	"dicho/internal/platform"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type chatFunc func(context.Context, ChatPrompt) (ChatAnswer, error)

func (f chatFunc) Chat(ctx context.Context, p ChatPrompt) (ChatAnswer, error) { return f(ctx, p) }
func (f chatFunc) Recommend(context.Context, Prompt) ([]Choice, error)        { return nil, ErrRejected }

func ask(text string) ChatInput {
	return ChatInput{Messages: []ChatMessage{{Role: "user", Text: text}}}
}

func seedLot(t *testing.T, db *platform.DB, sid string, quantity, days int) {
	t.Helper()
	if _, err := db.Pool.Exec(context.Background(), "INSERT INTO pantry.food_lots(id,space_id,food_id,unit_id,unit_factor,dimension,initial_qty,remaining_qty,base_remaining,purchased_on,expires_on,storage_location) VALUES($1,$2,'00000000-0000-7000-8000-000000000021','00000000-0000-7000-8000-000000000011',1,'mass',$3,$3,$3,$4::date-30,$4::date+$5::int,'chill')", platform.ID(), sid, quantity, db.Today().Format("2006-01-02"), days); err != nil {
		t.Fatal(err)
	}
}

func TestChatUsesOnlyCallerSpaceDataAndMapsRecipes(t *testing.T) {
	var seen ChatPrompt
	var held int32
	var s *Service
	var db *platform.DB
	s, db, user, sid, ids := setupAI(t, chatFunc(func(_ context.Context, p ChatPrompt) (ChatAnswer, error) {
		seen, held = p, db.Pool.Stat().AcquiredConns()
		return ChatAnswer{InScope: true, Answer: "Bạn nấu được Đậu hấp.", RecipeKeys: []string{"r01"}}, nil
	}))
	ctx := context.Background()
	other, otherSpace := seedAIUser(t, db), platform.ID()
	if _, err := db.Pool.Exec(ctx, "INSERT INTO household.spaces(id,kind,name,created_by) VALUES($1,'family','Nhà khác',$2)", otherSpace, other); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Pool.Exec(ctx, "INSERT INTO recipe.recipes(id,space_id,created_by,name,servings,kind,status) VALUES($1,$2,$3,'Món bí mật',2,'space','published')", platform.ID(), otherSpace, other); err != nil {
		t.Fatal(err)
	}
	seedLot(t, db, sid, 60, 2)
	seedLot(t, db, sid, 900, -1)
	seedLot(t, db, otherSpace, 777, 5)
	reply, err := s.Chat(ctx, user, sid, ask("Cách nấu đậu hấp?"))
	if err != nil {
		t.Fatal(err)
	}
	if held != 0 {
		t.Fatalf("provider called with %d connections held", held)
	}
	if !reply.InScope || len(reply.Recipes) != 1 || reply.Recipes[0].ID != ids[1] {
		t.Fatalf("mentioned recipe must rank first: %+v", reply)
	}
	raw, _ := json.Marshal(seen)
	if strings.Contains(string(raw), "777") || strings.Contains(string(raw), "bí mật") || strings.Contains(string(raw), user) {
		t.Fatalf("leaked foreign data: %s", raw)
	}
	if len(seen.Data.Pantry) != 2 || seen.Data.Pantry[0].DaysLeft != 2 || seen.Data.Pantry[1].DaysLeft != -1 {
		t.Fatalf("pantry %+v", seen.Data.Pantry)
	}
	if got := seen.Data.Recipes[0].Ingredients[0]; got.Stock != "short" || got.Quantity != 100 {
		t.Fatalf("expired lots must not count: %+v", got)
	}
	in := ask("Đủ cho một người không?")
	in.Servings = 1
	if _, err = s.Chat(ctx, user, sid, in); err != nil {
		t.Fatal(err)
	}
	if got := seen.Data.Recipes[0]; got.Servings != 1 || got.Ingredients[0].Quantity != 50 || got.Ingredients[0].Stock != "enough" {
		t.Fatalf("servings not scaled: %+v", got)
	}
	if _, err = s.Chat(ctx, other, sid, ask("Tủ lạnh có gì?")); statusOf(err) != 404 {
		t.Fatalf("outsider got %v", err)
	}
}

func TestChatReplacesOutOfScopeAnswerAndHidesProviderErrors(t *testing.T) {
	answer, failure := ChatAnswer{Answer: "Thủ đô của Pháp là Paris."}, error(nil)
	s, db, user, sid, _ := setupAI(t, chatFunc(func(context.Context, ChatPrompt) (ChatAnswer, error) { return answer, failure }))
	ctx := context.Background()
	reply, err := s.Chat(ctx, user, sid, ask("Thủ đô của Pháp?"))
	if err != nil || reply.InScope || reply.Answer != OutOfScopeAnswer || len(reply.Recipes) != 0 {
		t.Fatalf("out of scope leaked: %+v %v", reply, err)
	}
	failure = ErrUnavailable
	if _, err = s.Chat(ctx, user, sid, ask("Tủ lạnh có gì?")); statusOf(err) != 503 {
		t.Fatalf("provider failure %v", err)
	}
	if _, err = db.Pool.Exec(ctx, "UPDATE mealplan.ai_chat_quotas SET accepted=50"); err != nil {
		t.Fatal(err)
	}
	if _, err = s.Chat(ctx, user, sid, ask("Còn gì nữa?")); statusOf(err) != 429 {
		t.Fatalf("quota %v", err)
	}
	unconfigured := New(db, s.planner, nil)
	if _, err = unconfigured.Chat(ctx, user, sid, ask("Tủ lạnh có gì?")); statusOf(err) != 503 {
		t.Fatalf("unconfigured %v", err)
	}
}

func TestChatHTTPContractAndIdempotentReplay(t *testing.T) {
	calls := 0
	s, db, user, sid, _ := setupAI(t, chatFunc(func(context.Context, ChatPrompt) (ChatAnswer, error) {
		calls++
		return ChatAnswer{InScope: true, Answer: "Có cà chua.", RecipeKeys: []string{"r01"}}, nil
	}))
	contract, err := apicontract.New(api.Document)
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	s.Register(mux)
	handler, key, path := platform.Idempotency(db, mux), platform.ID(), "/it4788/v1/spaces/"+sid+"/ai-chat"
	call := func(body string) *httptest.ResponseRecorder {
		r := httptest.NewRequest("POST", path, strings.NewReader(body))
		r.Header.Set("Idempotency-Key", key)
		r = r.WithContext(platform.WithPrincipal(r.Context(), platform.Principal{UserID: user, SystemRole: "user"}))
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, r)
		return w
	}
	const body = `{"messages":[{"role":"user","text":"Tủ lạnh có gì?"}],"servings":2}`
	first, second := call(body), call(body)
	if first.Code != 200 || second.Code != 200 || first.Body.String() != second.Body.String() || second.Header().Get("Idempotent-Replayed") != "true" || calls != 1 {
		t.Fatalf("replay %d/%d calls=%d %s", first.Code, second.Code, calls, second.Body)
	}
	first.Header().Set("X-Request-ID", platform.ID())
	first.Header().Set("X-Trace-ID", strings.Repeat("a", 32))
	if err = contract.Response("POST", path, 200, first.Header(), first.Body.Bytes()); err != nil {
		t.Fatal(err)
	}
	if w := call(`{"messages":[{"role":"user","text":"Khác"}]}`); w.Code != 400 {
		t.Fatalf("key reuse %d", w.Code)
	}
	if _, err = db.Pool.Exec(context.Background(), "DELETE FROM household.space_members WHERE user_id=$1", user); err != nil {
		t.Fatal(err)
	}
	if w := call(body); w.Code != 404 {
		t.Fatalf("cached answer bypassed membership: %d", w.Code)
	}
}
