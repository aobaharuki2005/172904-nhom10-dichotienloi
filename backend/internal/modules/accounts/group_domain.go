package accounts

import (
	"strings"
	"unicode/utf8"

	"dicho/internal/platform"
)

type MemberRole string

const (
	roleLeader MemberRole = "leader"
	roleMember MemberRole = "member"
)

type SpaceKind string

const (
	kindFamily   SpaceKind = "family"
	kindPersonal SpaceKind = "personal"
)

// membership là tư cách của một người trong không gian; nó biết người đó được làm gì.
type membership struct {
	role MemberRole
	kind SpaceKind
}

func (m membership) IsLeader() bool { return m.role == roleLeader }

func (m membership) RequireLeader() error {
	if !m.IsLeader() {
		return platform.Forbidden()
	}
	return nil
}

// RequireFamily chặn các thao tác nhóm trên không gian cá nhân.
func (m membership) RequireFamily() error {
	if m.kind != kindFamily {
		return platform.Rule("Thao tác không áp dụng cho không gian cá nhân")
	}
	return nil
}

// CanLeave: trưởng nhóm chỉ được rời khi là người cuối cùng (MSG24).
func (m membership) CanLeave(memberCount int) error {
	if m.IsLeader() && memberCount > 1 {
		return platform.Rule("Hãy chuyển quyền trưởng nhóm trước khi rời nhóm")
	}
	return nil
}

// CanTransferTo kiểm tra vai trò hai bên; loại không gian kiểm tra riêng bằng CanChangeLeader.
func (m membership) CanTransferTo(target MemberRole) error {
	if err := m.RequireLeader(); err != nil {
		return err
	}
	if target != roleMember {
		return platform.Rule("Người nhận phải là thành viên trong nhóm")
	}
	return nil
}

func (k SpaceKind) CanChangeLeader() error {
	if k != kindFamily {
		return platform.Rule("Không thể chuyển quyền không gian cá nhân")
	}
	return nil
}

// groupCapacity là sĩ số hiện tại so với giới hạn cấu hình.
type groupCapacity struct{ Count, Maximum int }

func (c groupCapacity) CheckRoom() error {
	if c.Count >= c.Maximum {
		return platform.Rule("Nhóm đã đủ thành viên")
	}
	return nil
}

func validateGroupName(name string) error {
	n := utf8.RuneCountInString(strings.TrimSpace(name))
	if n < 3 || n > 50 {
		return platform.Invalid("Tên nhóm phải có 3–50 ký tự")
	}
	return nil
}
