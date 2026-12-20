package accounts

import (
	"crypto/rand"
	"strings"
	"unicode"

	"dicho/internal/platform"
)

const (
	inviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	inviteLength   = 8
)

// InviteCodeGenerator sinh mã mời; tách ra để thay được khi kiểm thử.
type InviteCodeGenerator interface {
	Generate() (string, error)
}

type randomInviteCodeGenerator struct{}

func (randomInviteCodeGenerator) Generate() (string, error) {
	b := make([]byte, inviteLength)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	for i := range b {
		b[i] = inviteAlphabet[int(b[i])%len(inviteAlphabet)]
	}
	return string(b), nil
}

// normalizeInvite bỏ khoảng trắng, viết hoa và kiểm tra ký tự hợp lệ (BR06).
func normalizeInvite(code string) (string, error) {
	code = strings.Map(func(r rune) rune {
		if unicode.IsSpace(r) {
			return -1
		}
		return unicode.ToUpper(r)
	}, code)
	if len(code) != inviteLength {
		return "", platform.Invalid("Mã mời phải có 8 ký tự hợp lệ")
	}
	for _, c := range code {
		if !strings.ContainsRune(inviteAlphabet, c) {
			return "", platform.Invalid("Mã mời phải có 8 ký tự hợp lệ")
		}
	}
	return code, nil
}

func inviteLink(base, code string) string {
	if base == "" {
		base = "https://dicho.example"
	}
	return base + "/join/" + code
}
