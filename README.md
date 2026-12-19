# SnapFB Downloader (FHD / 2K / 4K) — Office Edition

Giao diện tải video Facebook giống SnapFacebook, tối giản chỉ để tải nguyên video chất lượng cao nhất (**Full HD 1080p, 2K, 4K**) qua file `index.html` đặt ngay ở thư mục gốc cho **GitHub Pages**.

---

## Bước 1: Đăng lên GitHub Pages
1. Giải nén `fb-video-downloader.zip` và tải toàn bộ lên repo `https://github.com/bighappy9xx/FB_download_FBTQ`.
2. Vào **Settings** → **Pages** → chọn **Deploy from a branch** (`main` / `/ (root)`) → **Save**.

---

## Bước 2: Tạo Backend miễn phí (1-Click, không cần biết code)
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

---

## Bước 3: Giữ Render luôn thức 24/7 bằng UptimeRobot (Miễn phí)
Render gói Free sẽ ngủ sau 15 phút không dùng. Để giữ server luôn thức:
1. Vào [uptimerobot.com](https://uptimerobot.com/) → đăng ký/đăng nhập tài khoản miễn phí.
2. Bấm **+ Add New Monitor**:
   - **Monitor Type**: `HTTP(s)`
   - **Friendly Name**: `SnapFB Backend`
   - **URL (or IP)**: `https://snapfb-backend-xxxx.onrender.com/health` *(thay bằng link Render của bạn)*
   - **Monitoring Interval**: `5 minutes`
3. Bấm **Create Monitor**.
   *(Backend đã hỗ trợ sẵn cả `GET` và `HEAD` trên `/health` để UptimeRobot ping thành công 100%.)*
