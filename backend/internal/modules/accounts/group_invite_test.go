package accounts

import (
	"context"
	"reflect"
	"testing"
	"time"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

func TestRandomInviteCodesAreAccepted(t *testing.T) {
	seen := map[string]bool{}
	for range 200 {
		code, err := randomInviteCodeGenerator{}.Generate()
		if err != nil {
			t.Fatal(err)
		}
		if normalized, err := normalizeInvite(code); err != nil || normalized != code {
			t.Fatalf("generated code %q rejected: %v", code, err)
		}
		seen[code] = true
	}
	if len(seen) < 199 {
		t.Fatalf("only %d distinct codes", len(seen))
	}
}

func TestNormalizeInvite(t *testing.T) {
	for _, input := range []string{"A7K92MXQ", "a7k9 2mxq", " A7K9\t2MXQ\n"} {
		if got, err := normalizeInvite(input); err != nil || got != "A7K92MXQ" {
			t.Fatalf("%q: %q %v", input, got, err)
		}
	}
	for _, input := range []string{"", "A7K92MX", "A7K92MXQQ", "A7K92MX0", "A7K92MXI", "ĂÂÊÔ"} {
		_, err := normalizeInvite(input)
		wantGroupError(t, err, 400, 2002, "Mã mời phải có 8 ký tự hợp lệ")
	}
}

func TestInviteLink(t *testing.T) {
	if got := inviteLink("", "A7K92MXQ"); got != "https://dicho.example/join/A7K92MXQ" {
		t.Fatal(got)
	}
	if got := inviteLink("https://app.test", "A7K92MXQ"); got != "https://app.test/join/A7K92MXQ" {
		t.Fatal(got)
	}
}

type queuedNotice struct {
	kind string
	body map[string]any
	at   time.Time
}

type stubGroupClock struct{ at time.Time }

func (c stubGroupClock) Now() time.Time { return c.at }

func TestQueueGroupNotifierMessages(t *testing.T) {
	now := time.Date(2026, 11, 9, 8, 0, 0, 0, time.UTC)
	var got []queuedNotice
	keys := map[string]bool{}
	db := &platform.DB{Clock: stubGroupClock{now}, EnqueueFunc: func(_ context.Context, _ pgx.Tx, kind, key string, payload any, at time.Time) error {
		keys[key] = true
		got = append(got, queuedNotice{kind, payload.(map[string]any), at})
		return nil
	}}
	notifier := queueGroupNotifier{db}
	ctx := context.Background()
	for _, err := range []error{
		notifier.MemberJoined(ctx, nil, "space", "Gia đình", "leader", "user"),
		notifier.MemberRemoved(ctx, nil, "space", "user"),
		notifier.LeaderTransferred(ctx, nil, "space", "user"),
	} {
		if err != nil {
			t.Fatal(err)
		}
	}
	want := []queuedNotice{
		{"notification", map[string]any{"userId": "leader", "spaceId": "space", "title": "Thành viên mới", "body": "Một thành viên đã tham gia nhóm Gia đình", "type": "activity"}, now},
		{"notification", map[string]any{"userId": "user", "title": "Bạn đã rời nhóm", "body": "Trưởng nhóm đã xóa bạn khỏi nhóm", "type": "activity"}, now},
		{"notification", map[string]any{"userId": "user", "spaceId": "space", "title": "Quyền trưởng nhóm", "body": "Bạn đã trở thành trưởng nhóm", "type": "activity"}, now},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("notices %+v", got)
	}
	if len(keys) != 3 || !keys["join:space:user"] {
		t.Fatalf("keys %v", keys)
	}
}
