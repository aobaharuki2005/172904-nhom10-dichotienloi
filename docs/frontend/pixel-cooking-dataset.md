# Bộ dữ liệu nấu ăn hiện tại

[Tải trọn bộ ZIP](assets/cooking-dataset-current.zip)

Gói này được xuất từ mã frontend trong cùng nhánh. Kho gồm 126 thao tác,
130 GIF và 130 ảnh tĩnh, 205 icon pixel, 128 công thức mẫu và 13 tài sản JPEG.
Dữ liệu công thức dùng 150 tên nguyên liệu. Gói mang dữ liệu mẫu, không chứa
bản sao cơ sở dữ liệu người dùng.

| Tệp trong ZIP | Nội dung |
| --- | --- |
| `actions.json` | ID thao tác, từ khóa, pha, dụng cụ, khung hình và đường dẫn preview |
| `cooking-seed.json` | Công thức, định lượng, nơi bảo quản gợi ý và danh mục ảnh |
| `photos/credits.json` | Nguồn, tác giả và giấy phép của ảnh lấy từ Wikimedia Commons |
| `food-icons.json` | Danh mục icon nguyên liệu và đường dẫn PNG 128×128 |
| `leafy-cut-layers.json` | Lớp ảnh và điểm neo cho mẫu cắt rau cải và rau muống |
| `recipe-examples.json` | Câu hướng dẫn và hành động được app nhận diện |
| `previews/`, `sprites/`, `icons/`, `photos/` | Tài sản trực quan |

Hai mẫu cắt rau dùng chung lớp tay và dao ở 192×112. Clip rắc gia vị và tắt bếp
dùng cảnh cận 96×60. Các thao tác còn lại dùng khung gốc tương ứng trong app.

## Xuất lại

Chạy tại thư mục gốc repo sau khi cài phụ thuộc frontend bằng `npm ci`.
Cần Python 3 với Pillow.

```sh
python3 -m venv output/pixel-dataset-env
output/pixel-dataset-env/bin/python -m pip install Pillow
output/pixel-dataset-env/bin/python frontend/scripts/pixel-dataset/export.py output/cooking-dataset-current --scale 3
```

Để nạp công thức và ảnh vào môi trường demo, dùng
[script và hướng dẫn nạp dữ liệu](../../frontend/scripts/demo-food-images/README.md).
Dữ liệu đầu vào của script nằm trong
[cooking-seed-data.mjs](../../frontend/scripts/cooking-seed-data.mjs).
