# Photo Studio — Dàn Trang & In Ảnh Chuẩn mm

Ứng dụng web dàn trang và in ảnh chuẩn từng milimet (Photocard Kpop, Instax, Polaroid, ảnh ví 60×90, 70×100 mm, ảnh thẻ 2×3, 3×4, 4×6 cm...) chạy 100% trên trình duyệt, không tải ảnh lên máy chủ.

## Tính năng nổi bật
- **4 tông màu Pastel:** Kem Sữa & Hồng Phấn, Tím Oải Hương, Kem Be & Matcha, Rose Dark.
- **Bố cục chuẩn mm:** A4, A3, A5, 4R, 5R, Letter; tự xoay khung tối ưu số lượng ảnh; đường cắt nét liền / nét đứt / dấu góc in đậm rõ để cắt ảnh theo viền; bo tròn 4 góc Photocard.
- **Cỡ ảnh sẵn dùng:** Photocard 5.5×8.5, 6×9, 7×10, 9×13, 10×15, 13×18, 15×20 cm + ảnh thẻ 2×3, 3×4, 4×6 cm. Mặc định ảnh giữ **nguyên vẹn không bị cắt** trong khung (bấm "Lấp đầy khung" nếu muốn ảnh tràn khung).
- **Xóa tất cả ảnh:** 1 nút dọn sạch khay ảnh và mọi trang, có hộp thoại xác nhận.
- **Viền Polaroid Pastel & Chú thích viết tay:** 6 màu viền pastel + nút ký tự xinh.
- **Chỉnh ảnh nhanh & Filter 1 chạm:** Trong trẻo (Hàn Quốc), Nắng ấm, Film B&W, xoay, lật, zoom, kéo căn khung mượt trên cả máy tính và điện thoại.
- **Xuất file chuẩn in 300 / 600 DPI:** In trực tiếp đúng mm, xuất PDF nhiều trang, JPG nhẹ tiện gửi Zalo, PNG chất lượng gốc.
- **Hỗ trợ PWA:** Cài ra màn hình chính và dùng được cả khi offline.

## Chạy trên máy local
```bash
node server.mjs
```
Mở trình duyệt tại `http://localhost:5173`.

## Triển khai miễn phí
- **GitHub Pages:** Vào *Settings → Pages → Deploy from a branch* → chọn nhánh `main` và thư mục `/ (root)`.
- **Netlify / Cloudflare Pages:** Upload hoặc trỏ thư mục publish tới `app`.
