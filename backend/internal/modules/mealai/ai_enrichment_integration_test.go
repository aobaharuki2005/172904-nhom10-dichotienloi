//go:build integration

package mealai

import (
	"context"
	"encoding/json"
	"testing"
)

func TestAIWorkerSendsCandidateFactsAndStoresMissingAndExpiring(t *testing.T) {
	var seen Prompt
	s, db, user, sid, ids := setupAI(t, providerFunc(func(_ context.Context, p Prompt) ([]Choice, error) {
		seen = p
		return []Choice{{Key: p.Candidates[0].Key, Reason: "Món có sẵn nguyên liệu."}}, nil
	}))
	ctx := context.Background()
	job, err := s.Request(ctx, user, sid, aiInput(db))
	if err != nil {
		t.Fatal(err)
	}
	if job.Servings != 2 {
		t.Fatalf("pending job servings %+v", job)
	}
	if err = s.Handle(ctx, aiEvent(t, db, job.ID)); err != nil {
		t.Fatal(err)
	}
	if len(seen.Candidates) != 2 || seen.Limit != 2 || seen.Servings != 2 {
		t.Fatalf("prompt candidates/limit/servings %+v", seen)
	}
	first := seen.Candidates[0]
	if len(first.Ingredients) != 1 || first.Ingredients[0] != "Cà rốt" || len(first.Missing) != 1 || first.Missing[0] != "Cà rốt" {
		t.Fatalf("candidate facts %+v", first)
	}
	if first.Cost == nil || first.Cost.Total != 2500 || first.Cost.PerServing != 1250 || first.Cost.PricedLines != 1 || first.Cost.TotalLines != 1 {
		t.Fatalf("candidate cost %+v", first.Cost)
	}
	out, err := s.Get(ctx, user, sid, job.ID)
	if err != nil {
		t.Fatal(err)
	}
	if out.Servings != 2 || out.Status != "ready" || len(out.Items) != 1 {
		t.Fatalf("ready job %+v", out)
	}
	item := out.Items[0]
	if len(item.Missing) != 1 || item.Missing[0].Name != "Cà rốt" || item.ExpiringUsed == nil || len(item.ExpiringUsed) != 0 {
		t.Fatalf("stored item facts %+v", item)
	}
	if item.Recipe.EstimatedCost == nil || item.Recipe.EstimatedCost.PerServing != 1250 || item.Recipe.EstimatedCost.Total != 2500 {
		t.Fatalf("item cost %+v", item.Recipe.EstimatedCost)
	}
	if item.Recipe.ID != ids[0] && item.Recipe.ID != ids[1] {
		t.Fatalf("unexpected recipe %s", item.Recipe.ID)
	}
}

func TestAIGetBackfillsFactArraysForOlderStoredChoices(t *testing.T) {
	s, db, user, sid, ids := setupAI(t, providerFunc(defaultChoices))
	ctx := context.Background()
	job, err := s.Request(ctx, user, sid, aiInput(db))
	if err != nil {
		t.Fatal(err)
	}
	legacy, err := json.Marshal([]storedChoice{{RecipeID: ids[0], Reason: "Kết quả cũ"}})
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.Pool.Exec(ctx, "UPDATE mealplan.ai_jobs SET status='ready',result=$2,completed_at=$3 WHERE id=$1", job.ID, legacy, db.Clock.Now()); err != nil {
		t.Fatal(err)
	}
	out, err := s.Get(ctx, user, sid, job.ID)
	if err != nil || len(out.Items) != 1 {
		t.Fatalf("legacy job %+v %v", out, err)
	}
	item := out.Items[0]
	if item.Reason != "Kết quả cũ" || len(item.Missing) != 1 || item.Missing[0].Name != "Cà rốt" || item.ExpiringUsed == nil || len(item.ExpiringUsed) != 0 {
		t.Fatalf("legacy item %+v", item)
	}
	if out.Servings != 2 {
		t.Fatalf("legacy servings %d", out.Servings)
	}
}

func TestAIBudgetIsStoredAndSentToProvider(t *testing.T) {
	var seen Prompt
	s, db, user, sid, _ := setupAI(t, providerFunc(func(_ context.Context, p Prompt) ([]Choice, error) {
		seen = p
		return defaultChoices(context.Background(), p)
	}))
	ctx := context.Background()
	job, err := s.Request(ctx, user, sid, Input{Date: db.Today().Format("2006-01-02"), Servings: 2, Limit: 2, BudgetPerServing: 50000})
	if err != nil {
		t.Fatal(err)
	}
	if job.BudgetPerServing != 50000 {
		t.Fatalf("pending budget %+v", job)
	}
	if err = s.Handle(ctx, aiEvent(t, db, job.ID)); err != nil {
		t.Fatal(err)
	}
	if seen.BudgetPerServing != 50000 {
		t.Fatalf("provider prompt budget %+v", seen)
	}
	out, err := s.Get(ctx, user, sid, job.ID)
	if err != nil || out.Status != "ready" || out.BudgetPerServing != 50000 || len(out.Items) != 1 {
		t.Fatalf("ready job with budget %+v %v", out, err)
	}
}

func TestAIWorkerPoolsCandidatesWithoutPreferences(t *testing.T) {
	var seen Prompt
	s, db, user, sid, _ := setupAI(t, providerFunc(func(_ context.Context, p Prompt) ([]Choice, error) {
		seen = p
		return defaultChoices(context.Background(), p)
	}))
	ctx := context.Background()
	job, err := s.Request(ctx, user, sid, Input{Date: db.Today().Format("2006-01-02"), Servings: 1, Limit: 1})
	if err != nil {
		t.Fatal(err)
	}
	if err = s.Handle(ctx, aiEvent(t, db, job.ID)); err != nil {
		t.Fatal(err)
	}
	if seen.Limit != 1 || len(seen.Candidates) != 2 {
		t.Fatalf("pool prompt limit=%d candidates=%d", seen.Limit, len(seen.Candidates))
	}
	for _, c := range seen.Candidates {
		if c.Cost == nil || len(c.Ingredients) == 0 {
			t.Fatalf("candidate missing facts %+v", c)
		}
	}
	out, err := s.Get(ctx, user, sid, job.ID)
	if err != nil || len(out.Items) != 1 || out.Servings != 1 {
		t.Fatalf("result %+v %v", out, err)
	}
	if out.Items[0].Recipe.EstimatedCost == nil || out.Items[0].Recipe.EstimatedCost.Total != 1250 || out.Items[0].Recipe.EstimatedCost.PerServing != 1250 {
		t.Fatalf("scaled recipe cost %+v", out.Items[0].Recipe.EstimatedCost)
	}
}
