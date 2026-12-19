# FB Video Downloader (FHD / 2K / 4K) — Office Edition

Trình tải video Facebook chất lượng cao nhất (**Full HD 1080p, 2K QHD, 4K UHD**), gồm:
- **Frontend (`frontend/`)**: Web tĩnh tối ưu cho **GitHub Pages** để chia sẻ link cho toàn bộ nhân sự văn phòng.
- **Backend (`backend/`)**: API Python (`FastAPI` + `yt-dlp` + `ffmpeg`) tự động lấy luồng video chất lượng cao nhất và ghép âm thanh chuẩn `.mp4`.

---

## 1. Triển khai Backend (Xử lý tải & ghép FHD/2K/4K)

Bạn có thể chọn 1 trong 3 cách dưới đây tùy hạ tầng văn phòng:

### Cách A: Deploy miễn phí / nhanh qua Docker (Render, Railway, Fly.io, hoặc VPS)
Backend đã có sẵn [`backend/Dockerfile`](backend/Dockerfile).
- Khi deploy trên **Render / Railway**, chọn **Root Directory** là `backend` và runtime là **Docker**.
- Sau khi deploy xong, bạn sẽ nhận được URL dạng `https://fb-downloader-api.onrender.com`.

### Cách B: Chạy trên máy chủ văn phòng / Mac / PC & mở link qua Cloudflare Tunnel
1. Cài `ffmpeg` và Python dependencies:
   ```bash
   # Trên macOS:
   brew install ffmpeg

   cd backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   python main.py
   ```
2. Mở tunnel để nhân sự truy cập từ GitHub Pages (HTTPS):
   ```bash
   cloudflared tunnel --url http://localhost:8000
   ```
   Copy URL `https://....trycloudflare.com` (hoặc domain cố định của công ty).

---

## 2. Cấu hình URL Backend mặc định cho nhân sự

Mở file [`frontend/config.json`](frontend/config.json) và điền URL Backend vào `apiBaseUrl`:
```json
{
  "apiBaseUrl": "https://your-backend-domain.com",
  "officeName": "Tên Văn Phòng"
}
```
> Khi bạn điền sẵn ở đây rồi push lên GitHub, mọi nhân sự khi mở trang GitHub Pages sẽ kết nối tự động ngay lập tức, không cần tự cài đặt gì thêm.

---

## 3. Liên kết & Đẩy lên GitHub Pages

1. Khởi tạo git và liên kết với repository của bạn (nếu chưa liên kết):
   ```bash
   cd fb-video-downloader
   git init
   git branch -M main
   git add .
   git commit -m "Initial FB Video Downloader (FHD/2K/4K)"
   git remote add origin https://github.com/<username>/<repo-name>.git
   git push -u origin main
   ```
2. Trên GitHub Repository:
   - Vào **Settings** → **Pages**.
   - Ở mục **Build and deployment** → **Source**, chọn **GitHub Actions**.
   - Workflow `.github/workflows/deploy-pages.yml` sẽ tự động chạy và xuất bản website tại `https://<username>.github.io/<repo-name>/`.
