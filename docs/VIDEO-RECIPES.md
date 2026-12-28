---
id: production-house-video-recipes
type: guide
product: production-house
title: "Phối công thức sản xuất video"
status: active
updated: 2026-12-28
summary: "Tra cứu, phối vai trò, thử cảnh khó và học từ bản đã được đánh giá."
tags: [area/video]
export: []
---

# Phối công thức sản xuất video

POP. · Đồ chơi 3D · Robot lên dây cót thả viên bi sọc. Mỗi va chạm mở một cảnh, từ đường ray qua đàn gõ đến làn sóng màu và chữ POP.

BLOOM. · Vườn hoa đất nặn 3D · Hạt giống hai lá nảy qua các bậc màu, kích hoạt chậu gạch tự ráp rồi nở thành một vườn hoa. Chữ Swiss đổi theo nhịp.

Khối đồ chơi · Cho các khối bo góc khớp vào nhau. Giữ khe nối rõ và bóng tiếp xúc dưới đáy.

Chữ theo lưới · Căn chữ theo lưới. Chuyển từng từ vào nhịp nhấn, giữ đủ lâu để đọc.

Nảy và tiếp đất · Giảm độ cao sau mỗi lần chạm. Nén khối đúng điểm chạm rồi trở lại thể tích ban đầu.

## Chọn nhanh

| Mục tiêu | Phong cách | Kỹ thuật thử đầu tiên |
|---|---|---|
| Quảng cáo chai thủy tinh | glass-product | motion-3d-camera-orbit |
| Giải thích số liệu | dataviz | motion-animated-bar-chart |
| Giới thiệu ứng dụng | living-screencast | motion-active-nav-underline |
| Đồ chơi lắp ghép | brick-toy | motion-3d-assembly-animation |

## Từ brief đến bản thử

1. Chạy `node ph.mjs style recipe "Đồ chơi 3D lắp ghép 15 giây dọc"`. Kiểm tra từng lý do và đối chiếu với mục tiêu. Nếu cần chọn tay, dùng `node ph.mjs style mix "Lắp xe" brick-toy motion-3d-assembly-animation audio-foley`.
2. Giữ một phong cách chính. Mượn riêng ánh sáng, chữ hoặc chuyển động từ thẻ khác. Khi có hai góc máy xung đột, ưu tiên yêu cầu của brief.
3. Chọn một đoạn thử ngắn quanh điểm khớp khó nhất. Xem từng khung tiếp xúc, kiểm tra bóng và tiếng chạm. Đổi một biến mỗi lần để biết điều gì cải thiện.
4. Ghi điều cần giữ, có thể đổi và cách kiểm tra vào công thức của dự án. Chỉ lưu thành công thức đã đánh giá khi có phản hồi tốt rõ ràng. Xem docs/AI.md để biết cách lưu.
