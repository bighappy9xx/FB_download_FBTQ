# SnapFB Downloader (FHD / 2K / 4K) — Office Edition

Giao diện tải video Facebook giống SnapFacebook, tối giản chỉ để tải nguyên video chất lượng cao nhất (**Full HD 1080p, 2K, 4K**) qua file `index.html` đặt ngay ở thư mục gốc cho **GitHub Pages**.

## Cấu trúc
- `index.html`, `styles.css`, `app.js`, `config.json`: Giao diện web tĩnh chạy trực tiếp trên GitHub Pages.
- `backend/`: API Python (`FastAPI` + `yt-dlp` + `ffmpeg`) để lấy link & ghép luồng hình + tiếng chuẩn MP4 cho FHD/2K/4K.

## Cách bật GitHub Pages nhanh nhất
1. Tải toàn bộ thư mục/file lên repository GitHub của bạn (chú ý có file `index.html` ở thư mục gốc).
2. Vào **Settings** → **Pages** → chọn **Deploy from a branch** → nhánh `main` / `/ (root)` → **Save** (hoặc chọn **GitHub Actions**).
3. Chạy `backend/` (trên Render/Railway/Docker hoặc máy văn phòng qua Cloudflare Tunnel), sau đó điền URL Backend vào `config.json`:
   ```json
   {
     "apiBaseUrl": "https://your-backend-url.com",
     "officeName": "SnapFB"
   }
   ```
   Khi đã điền vào `config.json`, toàn bộ nhân sự văn phòng chỉ cần mở link GitHub Pages, dán link Facebook và bấm **Tải xuống**.
