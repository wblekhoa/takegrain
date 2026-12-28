---
id: production-house-voice-pipeline
type: guide
product: production-house
title: "Chuẩn bị và kiểm tra lời đọc"
status: active
updated: 2026-12-28
summary: "Lập bản lời có thời lượng, lưu nguồn và nghe kiểm tra sau khi ghép."
tags: [area/video]
export: []
---

# Chuẩn bị và kiểm tra lời đọc

Hai phim mẫu dùng nhạc và hiệu ứng. Chưa kết nối dịch vụ giọng nói. Chỉ dùng giọng đã được phép, thu theo đoạn và nghe lại từ đầu tới cuối.

## Khi có lời đọc

1. Chốt ngôn ngữ, người đọc được phép sử dụng và cách đọc tên riêng. Nếu chưa có âm thanh, lập bảng lời theo cảnh và ghi rõ thời lượng ước tính.
2. Giữ bản ghi gốc trong thư mục footage của dự án. Ghi từng đoạn có điểm nghỉ tự nhiên. Đo thời lượng thật trước khi khóa chuyển động.
3. Dùng `node ph.mjs style show audio-dialogue-editing` để rà điểm nối. Nếu có nền, tra thêm audio-ducking và nghe kỹ đầu câu.
4. Nghe bản xuất bằng tai nghe và loa nhỏ. Kiểm tra phụ âm cuối, chỗ lấy hơi, độ rõ và đồng bộ hình tiếng. Không đánh dấu đã nghe nếu mới đọc kịch bản.
