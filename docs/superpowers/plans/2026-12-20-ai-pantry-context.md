# Kế hoạch tối ưu gợi ý món theo tồn kho

**Mục tiêu** Giúp Gemini hiểu nguyên liệu thực có và mở rộng lựa chọn khi người dùng hỏi lại.

**Đặc tả** UC18, biến thể D, trong `chapters/c2/pr-ke-hoach.tex`.

**Kiến trúc** PostgreSQL và dịch vụ kho xác định lượng khả dụng theo ngày nấu. Backend gửi cho Gemini một vector thưa dạng JSON gồm tên, lượng theo đơn vị cơ sở và số ngày tới hạn gần nhất. Backend chọn ứng viên từ điểm tồn kho, từ khóa yêu cầu, độ khác biệt về nguyên liệu và lịch sử ba kết quả gần đây. Gemini xếp hạng và giải thích các công thức có mã tạm đã được xác nhận.

- [ ] Trong `planning/suggestions.go` lấy ảnh chụp tồn kho cùng lần gọi xếp hạng. Gộp theo thực phẩm và nhóm đại lượng, bỏ lô ngoài phạm vi ngày nấu theo logic tồn kho hiện hành, sắp xếp theo hạn dùng và giới hạn 60 dòng.
- [ ] Trong `mealai/provider.go` bổ sung trường `pantry` trong prompt và kiểm tra kiểu, số lượng, đơn vị. Cập nhật nội dung đồng ý gửi dữ liệu. API ứng dụng giữ nguyên.
- [ ] Trong `mealai/worker.go` và `mealai/candidates.go` giữ tối đa 10 ứng viên, ưu tiên từ khóa thực sự khớp tên hoặc nguyên liệu, giảm điểm ứng viên quá giống và món đã gợi ý gần đây. Lịch sử chỉ áp dụng cho cùng người dùng và không gian. Khi kho hoặc danh mục ít, giữ các món có thể gợi ý.
- [ ] Chạy test vector gộp nhiều lô, bỏ lô hết hạn, món trùng tên, từ khóa tiếng Việt, ưu tiên ứng viên khác và kết quả khi có ít công thức. Kiểm tra Gemini trên staging với cùng tồn kho và các yêu cầu khác nhau. Ghi tên món, nguyên liệu thiếu và mức trùng sau khi hỏi lại.

Embedding ngữ nghĩa phù hợp để làm truy hồi bổ sung theo sở thích. Pha này dùng tên, lượng và đơn vị trong JSON để mô hình đọc được dữ liệu kho trực tiếp, đồng thời giữ phép tính định lượng ở backend.

[Google về xếp hạng lại và tính đa dạng](https://developers.google.com/machine-learning/recommendation/dnn/re-ranking) · [Gemini về embeddings](https://ai.google.dev/gemini-api/docs/embeddings) · [Gemini về đầu ra có cấu trúc](https://ai.google.dev/gemini-api/docs/structured-output)
