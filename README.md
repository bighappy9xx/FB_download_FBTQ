# SnapFB Downloader (FHD / 2K / 4K) — Office Edition

Giao diện tải video Facebook giống SnapFacebook, tối giản chỉ để tải nguyên video chất lượng cao nhất (**Full HD 1080p, 2K, 4K**) qua file `index.html` đặt ngay ở thư mục gốc cho **GitHub Pages**.

---

## Bước 1: Đăng lên GitHub Pages
1. Giải nén `fb-video-downloader.zip` và tải toàn bộ lên repo `https://github.com/bighappy9xx/FB_download_FBTQ`.
2. Vào **Settings** → **Pages** → chọn **Deploy from a branch** (`main` / `/ (root)`) → **Save**.

---

## Bước 2: Tạo Backend miễn phí (1-Click, không cần biết code)
GitHub Pages chỉ chạy giao diện web tĩnh, nên cần 1 link Backend xử lý tải & ghép video 2K/4K. Đã có sẵn file `render.yaml` tự động hóa hoàn toàn:

1. Bấm vào link này:
   👉 **[Deploy to Render (1-Click)](https://render.com/deploy?repo=https://github.com/bighappy9xx/FB_download_FBTQ)**
2. Đăng nhập bằng tài khoản GitHub của bạn → bấm **Apply**.
3. Đợi ~2 phút để Render tự cài đặt xong, copy link dạng `https://snapfb-backend-xxxx.onrender.com`.
4. Dán link đó vào file `config.json` trên GitHub:
   ```json
   {
     "apiBaseUrl": "https://snapfb-backend-xxxx.onrender.com",
     "officeName": "SnapFB"
   }
   ```
Từ đó trở đi, toàn bộ nhân sự văn phòng chỉ cần mở `https://bighappy9xx.github.io/FB_download_FBTQ/` là tải được ngay!
