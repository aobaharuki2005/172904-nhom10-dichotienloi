package accounts

import (
	"errors"
	"strings"
	"testing"

	"dicho/internal/platform"
)

func wantGroupError(t *testing.T, err error, status, code int, message string) {
	t.Helper()
	var got *platform.Error
	if !errors.As(err, &got) {
		t.Fatalf("error = %v, want %q", err, message)
	}
	if got.Status != status || got.Code != code || got.Message != message {
		t.Fatalf("error = %d/%d %q, want %d/%d %q", got.Status, got.Code, got.Message, status, code, message)
	}
}

func TestLeaderMustTransferBeforeLeaving(t *testing.T) {
	leader, member := membership{roleLeader, kindFamily}, membership{roleMember, kindFamily}
	wantGroupError(t, leader.CanLeave(2), 422, 4004, "Hãy chuyển quyền trưởng nhóm trước khi rời nhóm")
	if err := leader.CanLeave(1); err != nil {
		t.Fatalf("last leader must be able to leave: %v", err)
	}
	if err := member.CanLeave(5); err != nil {
		t.Fatalf("member must be able to leave: %v", err)
	}
}

func TestOnlyLeaderManagesGroup(t *testing.T) {
	if err := (membership{roleLeader, kindFamily}).RequireLeader(); err != nil {
		t.Fatal(err)
	}
	wantGroupError(t, membership{roleMember, kindFamily}.RequireLeader(), 403, 3007, "Không có quyền thực hiện")
}

func TestGroupActionsRejectPersonalSpace(t *testing.T) {
	if err := (membership{roleLeader, kindFamily}).RequireFamily(); err != nil {
		t.Fatal(err)
	}
	wantGroupError(t, membership{roleLeader, kindPersonal}.RequireFamily(), 422, 4004, "Thao tác không áp dụng cho không gian cá nhân")
	if err := kindFamily.CanChangeLeader(); err != nil {
		t.Fatal(err)
	}
	wantGroupError(t, kindPersonal.CanChangeLeader(), 422, 4004, "Không thể chuyển quyền không gian cá nhân")
}

func TestLeadershipTransferRoles(t *testing.T) {
	leader, member := membership{role: roleLeader}, membership{role: roleMember}
	if err := leader.CanTransferTo(roleMember); err != nil {
		t.Fatal(err)
	}
	wantGroupError(t, member.CanTransferTo(roleMember), 403, 3007, "Không có quyền thực hiện")
	wantGroupError(t, leader.CanTransferTo(roleLeader), 422, 4004, "Người nhận phải là thành viên trong nhóm")
}

func TestGroupCapacity(t *testing.T) {
	if err := (groupCapacity{9, 10}).CheckRoom(); err != nil {
		t.Fatal(err)
	}
	for _, count := range []int{10, 11} {
		wantGroupError(t, groupCapacity{count, 10}.CheckRoom(), 422, 4004, "Nhóm đã đủ thành viên")
	}
}

func TestValidateGroupNameCountsTrimmedCharacters(t *testing.T) {
	for _, name := range []string{"Nhà", strings.Repeat("ữ", 50), "  Nhà  "} {
		if err := validateGroupName(name); err != nil {
			t.Fatalf("%q: %v", name, err)
		}
	}
	for _, name := range []string{"", "  ab  ", strings.Repeat("ữ", 51)} {
		wantGroupError(t, validateGroupName(name), 400, 2002, "Tên nhóm phải có 3–50 ký tự")
	}
}
