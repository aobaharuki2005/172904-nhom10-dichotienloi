package accounts

import (
	"context"
	"errors"
	"reflect"
	"testing"
	"time"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

// fakeGroupStore thay Postgres: giữ một mã mời và ghi lại thứ tự thao tác.
type fakeGroupStore struct {
	groupRepository
	memberRepository
	inviteRepository
	usable bool
	calls  []string
}

func (f *fakeGroupStore) Lock(_ context.Context, _ pgx.Tx, sid string) error {
	f.calls = append(f.calls, "lock:"+sid)
	return nil
}
func (f *fakeGroupStore) Dissolve(_ context.Context, _ pgx.Tx, sid string, _ time.Time) error {
	f.calls = append(f.calls, "dissolve:"+sid)
	return nil
}
func (f *fakeGroupStore) Count(context.Context, pgx.Tx, string) (int, error) { return 3, nil }
func (f *fakeGroupStore) RevokeActive(_ context.Context, _ pgx.Tx, sid string, _ time.Time) error {
	f.calls = append(f.calls, "revoke:"+sid)
	return nil
}
func (f *fakeGroupStore) SpaceOf(_ context.Context, _ pgx.Tx, code string) (string, bool, error) {
	f.calls = append(f.calls, "space-of:"+code)
	return "space", code == "A7K92MXQ", nil
}
func (f *fakeGroupStore) FindUsable(context.Context, pgx.Tx, string, time.Time) (string, int, bool, error) {
	f.calls = append(f.calls, "find-usable")
	return "Nhóm Gia đình", 3, f.usable, nil
}

type fakeGroupSettings struct{ validate mediaValidator }

func (fakeGroupSettings) configInt(_ context.Context, _ platform.Querier, _ string, fallback int) int {
	return fallback
}
func (fakeGroupSettings) inviteBaseURL() string            { return "https://app.test" }
func (f fakeGroupSettings) mediaValidator() mediaValidator { return f.validate }

type brokenInviteCodes struct{ err error }

func (b brokenInviteCodes) Generate() (string, error) { return "", b.err }

func groupFixture(store *fakeGroupStore) *groupService {
	db := &platform.DB{Clock: stubGroupClock{time.Date(2026, 11, 9, 8, 0, 0, 0, time.UTC)}, EnqueueFunc: func(_ context.Context, _ pgx.Tx, kind, key string, _ any, _ time.Time) error {
		store.calls = append(store.calls, kind+":"+key)
		return nil
	}}
	return &groupService{db: db, settings: fakeGroupSettings{}, groups: store, members: store, invites: store}
}

func TestLockInvitedGroupRechecksCodeAfterLocking(t *testing.T) {
	store := &fakeGroupStore{usable: true}
	out, err := groupFixture(store).lockInvitedGroup(context.Background(), nil, "A7K92MXQ")
	if err != nil || out.SpaceID != "space" || out.Name != "Nhóm Gia đình" || out.Capacity.Count != 3 {
		t.Fatalf("%+v %v", out, err)
	}
	if want := []string{"space-of:A7K92MXQ", "lock:space", "find-usable"}; !reflect.DeepEqual(store.calls, want) {
		t.Fatalf("calls %v, want %v", store.calls, want)
	}
}

func TestUnknownAndExpiredCodesLookTheSame(t *testing.T) {
	for _, code := range []string{"KD82PQ4M", "A7K92MXQ"} {
		_, err := groupFixture(&fakeGroupStore{}).lockInvitedGroup(context.Background(), nil, code)
		wantGroupError(t, err, 422, 4004, "Mã mời sai hoặc đã hết hạn")
	}
}

func TestDissolveRevokesInviteThenQueuesPurge(t *testing.T) {
	store := &fakeGroupStore{}
	if err := groupFixture(store).dissolve(context.Background(), nil, "space"); err != nil {
		t.Fatal(err)
	}
	if want := []string{"revoke:space", "dissolve:space", "space.purge:space"}; !reflect.DeepEqual(store.calls, want) {
		t.Fatalf("calls %v, want %v", store.calls, want)
	}
}

func TestCapacityReadsConfiguredMaximum(t *testing.T) {
	got, err := groupFixture(&fakeGroupStore{}).capacity(context.Background(), nil, "space")
	if err != nil || got != (groupCapacity{Count: 3, Maximum: 10}) {
		t.Fatalf("%+v %v", got, err)
	}
}

func TestCreateInviteStopsWhenGeneratorFails(t *testing.T) {
	s := groupFixture(&fakeGroupStore{})
	broken := errors.New("no entropy")
	s.codes = brokenInviteCodes{broken}
	if _, err := s.CreateInvite(context.Background(), "space", "user"); !errors.Is(err, broken) {
		t.Fatal(err)
	}
}

func TestNewAvatar(t *testing.T) {
	ctx, s := context.Background(), groupFixture(&fakeGroupStore{})
	if got, err := s.newAvatar(ctx, nil, "space", "user", ""); got != nil || err != nil {
		t.Fatalf("clearing the avatar: %v %v", got, err)
	}
	_, err := s.newAvatar(ctx, nil, "space", "user", "object")
	wantGroupError(t, err, 422, 4004, "Dịch vụ xác thực ảnh chưa được cấu hình")
	s.settings = fakeGroupSettings{func(_ context.Context, _ pgx.Tx, user, purpose, owner, object string) error {
		if user != "user" || purpose != "space" || owner != "space" || object != "object" {
			return errors.New("wrong arguments")
		}
		return nil
	}}
	if got, err := s.newAvatar(ctx, nil, "space", "user", "object"); err != nil || got == nil || *got != "object" {
		t.Fatalf("setting the avatar: %v %v", got, err)
	}
}

func TestGroupPatchMetadata(t *testing.T) {
	name, none := "  Nhóm mới ", ""
	if got := (groupPatch{}).metadata(); len(got) != 0 {
		t.Fatalf("%v", got)
	}
	want := map[string]any{"name": "Nhóm mới", "avatarObjectId": nil}
	if got := (groupPatch{Name: &name, Avatar: &none}).metadata(); !reflect.DeepEqual(got, want) {
		t.Fatalf("%v, want %v", got, want)
	}
}
