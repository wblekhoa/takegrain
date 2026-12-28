---
id: production-house-directing-camera-resources
type: guide
product: production-house
title: "Chọn góc máy và điểm cắt"
status: active
updated: 2026-12-28
summary: "Chọn máy theo thông tin người xem cần thấy và kiểm tra sự liên tục."
tags: [area/video]
export: []
---

# Chọn góc máy và điểm cắt

Mở cận mặt robot, hạ máy theo viên bi rồi chuyển sang góc nhìn từ trên cao khi bi vào vòng tròn.

## Chọn theo mục đích

| Muốn thấy | Thẻ tra cứu | Điểm cần kiểm tra |
|---|---|---|
| Bàn tay thao tác | camera-static-shot | Trọn vùng thao tác, không rung khung |
| Bề mặt sản phẩm | motion-3d-camera-orbit | Tâm sản phẩm ổn định, phản xạ di chuyển |
| Một chi tiết nhỏ | editorial-cut-in | Khớp vị trí từ toàn sang cận |
| Hai góc của một hành động | transition-cut-on-action | Không lặp hoặc mất động tác |

Mở thẻ bằng `node ph.mjs style show camera-static-shot`. Thử chuyển động máy riêng với chuyển động chủ thể. Nếu brief khóa máy, giữ máy đứng yên và đổi ánh sáng hoặc hành động. Xem ba khung quanh điểm cắt để kiểm tra trục nhìn, chiều chuyển động và vật đang cầm.
