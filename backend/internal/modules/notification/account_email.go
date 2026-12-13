package notification

import (
	"bytes"
	"context"
	_ "embed"
	"html/template"
	"strings"
)

//go:embed account_email.html
var accountEmailHTML string

var accountEmailTemplate = template.Must(template.New("account-email").Parse(accountEmailHTML))

type htmlEmailSender interface {
	SendHTML(ctx context.Context, to, subject, plain, html string) error
}

type accountEmailContent struct {
	Title, Intro, Code, Body, Note string
}

func (s *Service) sendEmail(ctx context.Context, event emailEvent) error {
	subject := event.Subject
	content := accountEmailContent{Title: subject, Body: event.Body}
	if event.Code != "" {
		content.Title = "Xác thực tài khoản"
		content.Intro = "Nhập mã dưới đây trong ứng dụng để hoàn tất đăng ký."
		switch event.Purpose {
		case "reset_password":
			content.Title = "Đặt lại mật khẩu"
			content.Intro = "Nhập mã dưới đây trong ứng dụng để tiếp tục đặt lại mật khẩu."
		case "register":
		default:
			content.Intro = "Nhập mã dưới đây trong ứng dụng để tiếp tục xác thực."
		}
		content.Code = event.Code
		content.Body = ""
		content.Note = "Không chia sẻ mã này. Nếu bạn không yêu cầu mã, bạn có thể bỏ qua thư này."
		if subject == "" {
			subject = content.Title + " Đi chợ thông minh"
		}
	} else {
		if subject == "" {
			subject = "Thông báo từ Đi chợ thông minh"
			content.Title = subject
		}
		content.Intro = "Bạn có một thông báo về tài khoản."
		if subject == "Tài khoản bị khóa" {
			content.Intro = "Quản trị viên đã khóa tài khoản của bạn vì lý do dưới đây."
			content.Note = "Nếu cần giải đáp, hãy liên hệ quản trị viên."
		}
	}
	parts := []string{content.Title, content.Intro}
	if content.Code != "" {
		parts = append(parts, "Mã xác thực của bạn: "+content.Code)
	}
	if content.Body != "" {
		parts = append(parts, content.Body)
	}
	if content.Note != "" {
		parts = append(parts, content.Note)
	}
	plain := strings.Join(append(parts, "Thư tự động từ Đi chợ thông minh."), "\n\n")
	sender, ok := s.email.(htmlEmailSender)
	if !ok {
		return s.email.Send(ctx, event.To, subject, plain)
	}
	var html bytes.Buffer
	if err := accountEmailTemplate.Execute(&html, content); err != nil {
		return err
	}
	return sender.SendHTML(ctx, event.To, subject, plain, html.String())
}
