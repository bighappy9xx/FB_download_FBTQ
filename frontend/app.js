const STORAGE_API_KEY = "fb_dl_api_base_url";
const STORAGE_HISTORY_KEY = "fb_dl_history";

let defaultConfigApiUrl = "";
let activeApiUrl = "";
let currentVideoData = null;

// DOM Elements
const serverStatusEl = document.getElementById("server-status");
const serverStatusTextEl = document.getElementById("server-status-text");
const toggleSettingsBtn = document.getElementById("toggle-settings-btn");
const closeSettingsBtn = document.getElementById("close-settings-btn");
const settingsPanel = document.getElementById("settings-panel");
const apiUrlInput = document.getElementById("api-url-input");
const saveApiBtn = document.getElementById("save-api-btn");
const resetApiBtn = document.getElementById("reset-api-btn");

const analyzeForm = document.getElementById("analyze-form");
const fbUrlInput = document.getElementById("fb-url-input");
const pasteBtn = document.getElementById("paste-btn");
const analyzeBtn = document.getElementById("analyze-btn");
const alertBox = document.getElementById("alert-box");

const resultCard = document.getElementById("result-card");
const videoThumb = document.getElementById("video-thumb");
const videoDuration = document.getElementById("video-duration");
const highestBadge = document.getElementById("highest-badge");
const videoUploader = document.getElementById("video-uploader");
const videoTitle = document.getElementById("video-title");
const downloadBestBtn = document.getElementById("download-best-btn");
const downloadBestLabel = document.getElementById("download-best-label");
const formatsList = document.getElementById("formats-list");

const historySection = document.getElementById("history-section");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history-btn");

function normalizeBaseUrl(url) {
  return (url || "").trim().replace(/\/+$/, "");
}

function showAlert(message, type = "error") {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
  alertBox.classList.remove("hidden");
}

function hideAlert() {
  alertBox.classList.add("hidden");
}

function setLoading(isLoading) {
  analyzeBtn.disabled = isLoading;
  const label = analyzeBtn.querySelector(".btn-label");
  const spinner = analyzeBtn.querySelector(".spinner");
  label.textContent = isLoading ? "Đang phân tích..." : "Phân tích video";
  spinner.classList.toggle("hidden", !isLoading);
}

function formatDuration(seconds) {
  if (!seconds || Number.isNaN(seconds)) return "";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function badgeClass(badge) {
  const b = (badge || "").toLowerCase();
  if (b === "4k") return "badge-4k";
  if (b === "2k") return "badge-2k";
  if (b === "fhd") return "badge-fhd";
  if (b === "hd") return "badge-hd";
  return "badge-sd";
}

async function loadConfig() {
  try {
    const res = await fetch("config.json", { cache: "no-store" });
    if (res.ok) {
      const cfg = await res.json();
      defaultConfigApiUrl = normalizeBaseUrl(cfg.apiBaseUrl);
      if (cfg.officeName) {
        document.getElementById("app-title").textContent = `${cfg.officeName} · FB Downloader`;
      }
    }
  } catch {
    // Ignore if config.json is missing
  }

  const saved = normalizeBaseUrl(localStorage.getItem(STORAGE_API_KEY));
  activeApiUrl = saved || defaultConfigApiUrl;
  apiUrlInput.value = activeApiUrl;

  if (!activeApiUrl) {
    settingsPanel.classList.remove("hidden");
    setStatus("offline", "Chưa cấu hình Backend URL");
  } else {
    await checkServerHealth();
  }
}

function setStatus(state, text) {
  serverStatusEl.className = `status-pill status-${state}`;
  serverStatusTextEl.textContent = text;
}

async function checkServerHealth() {
  if (!activeApiUrl) {
    setStatus("offline", "Chưa cấu hình Backend URL");
    return false;
  }

  setStatus("checking", "Đang kiểm tra server...");
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`${activeApiUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const ffmpegText = data.ffmpeg ? "FFmpeg sẵn sàng" : "Thiếu FFmpeg";
    setStatus("online", `Server Online · ${ffmpegText}`);
    return true;
  } catch {
    setStatus("offline", "Không kết nối được server");
    return false;
  }
}

function triggerDownload(url, formatId, labelText) {
  if (!activeApiUrl) {
    showAlert("Vui lòng cấu hình địa chỉ Backend Server trước khi tải.", "error");
    settingsPanel.classList.remove("hidden");
    return;
  }

  const params = new URLSearchParams({
    url,
    format_id: formatId || "best",
  });
  const downloadEndpoint = `${activeApiUrl}/api/download?${params.toString()}`;

  showAlert(
    `Đang tải & ghép luồng (${labelText}). Trình duyệt sẽ tự động lưu file MP4 ngay khi server xử lý xong...`,
    "info"
  );

  // Use native browser navigation/download so large 2K/4K MP4 streams directly to disk
  const link = document.createElement("a");
  link.href = downloadEndpoint;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function renderVideoInfo(data, originalUrl) {
  currentVideoData = { ...data, originalUrl };

  videoThumb.src = data.thumbnail || "";
  videoThumb.alt = data.title || "Facebook Video";

  const dur = formatDuration(data.duration);
  if (dur) {
    videoDuration.textContent = dur;
    videoDuration.classList.remove("hidden");
  } else {
    videoDuration.classList.add("hidden");
  }

  highestBadge.textContent = data.highest_badge || "BEST";
  highestBadge.className = `quality-badge ${badgeClass(data.highest_badge)}`;
  videoUploader.textContent = data.uploader || "Facebook";
  videoTitle.textContent = data.title || "Video Facebook";

  const highestFormat = (data.formats && data.formats[0]) || {
    format_id: "best",
    label: "Chất lượng cao nhất",
  };
  downloadBestLabel.textContent = `Tải cao nhất · ${highestFormat.label}`;
  downloadBestBtn.onclick = () =>
    triggerDownload(originalUrl, highestFormat.format_id, highestFormat.label);

  formatsList.innerHTML = "";
  (data.formats || []).forEach((fmt) => {
    const item = document.createElement("div");
    item.className = "format-item";

    const subParts = ["MP4"];
    if (fmt.fps) subParts.push(`${fmt.fps}fps`);
    if (fmt.filesize_text) subParts.push(`~${fmt.filesize_text}`);
    if (fmt.requires_merge) subParts.push("Ghép Audio");

    item.innerHTML = `
      <div class="format-info">
        <div class="format-title-row">
          <span class="quality-badge ${badgeClass(fmt.badge)}">${fmt.badge}</span>
          <span>${fmt.label}</span>
        </div>
        <span class="format-sub">${subParts.join(" · ")}</span>
      </div>
      <button class="btn-dl-sm" type="button">Tải xuống</button>
    `;

    item.querySelector("button").addEventListener("click", () => {
      triggerDownload(originalUrl, fmt.format_id, fmt.label);
    });

    formatsList.appendChild(item);
  });

  resultCard.classList.remove("hidden");
  saveHistory({
    url: originalUrl,
    title: data.title || "Video Facebook",
    badge: data.highest_badge || "HD",
    time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
  });
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveHistory(entry) {
  const list = getHistory().filter((item) => item.url !== entry.url);
  list.unshift(entry);
  localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
  renderHistory();
}

function renderHistory() {
  const list = getHistory();
  if (!list.length) {
    historySection.classList.add("hidden");
    return;
  }

  historyList.innerHTML = "";
  list.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-item";
    row.innerHTML = `
      <span class="history-title">${escapeHtml(item.title)}</span>
      <span class="history-meta">${escapeHtml(item.badge)} · ${escapeHtml(item.time)}</span>
    `;
    row.addEventListener("click", () => {
      fbUrlInput.value = item.url;
      analyzeForm.requestSubmit();
    });
    historyList.appendChild(row);
  });

  historySection.classList.remove("hidden");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Event Listeners
toggleSettingsBtn.addEventListener("click", () => {
  settingsPanel.classList.toggle("hidden");
});

closeSettingsBtn.addEventListener("click", () => {
  settingsPanel.classList.add("hidden");
});

saveApiBtn.addEventListener("click", async () => {
  const val = normalizeBaseUrl(apiUrlInput.value);
  if (!val) {
    showAlert("Vui lòng nhập URL hợp lệ của Backend Server.", "error");
    return;
  }
  activeApiUrl = val;
  localStorage.setItem(STORAGE_API_KEY, val);
  hideAlert();
  const ok = await checkServerHealth();
  if (ok) {
    showAlert("Đã kết nối thành công tới Backend Server!", "success");
    settingsPanel.classList.add("hidden");
  } else {
    showAlert("Không thể kết nối tới Backend URL này. Hãy kiểm tra lại server.", "error");
  }
});

resetApiBtn.addEventListener("click", async () => {
  localStorage.removeItem(STORAGE_API_KEY);
  activeApiUrl = defaultConfigApiUrl;
  apiUrlInput.value = activeApiUrl;
  await checkServerHealth();
});

pasteBtn.addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      fbUrlInput.value = text.trim();
      fbUrlInput.focus();
    }
  } catch {
    showAlert("Trình duyệt không cho phép đọc clipboard tự động. Bạn hãy nhấn Ctrl+V / Cmd+V.", "info");
  }
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_HISTORY_KEY);
  renderHistory();
});

analyzeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAlert();

  if (!activeApiUrl) {
    settingsPanel.classList.remove("hidden");
    showAlert("Bạn chưa cấu hình Backend API URL. Hãy nhập địa chỉ server ở khung Cấu hình phía trên.", "error");
    return;
  }

  const fbUrl = fbUrlInput.value.trim();
  if (!fbUrl) {
    showAlert("Vui lòng dán đường dẫn video Facebook.", "error");
    return;
  }

  setLoading(true);
  resultCard.classList.add("hidden");

  try {
    const res = await fetch(`${activeApiUrl}/api/info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: fbUrl }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Lỗi máy chủ (${res.status})`);
    }

    renderVideoInfo(data, fbUrl);
  } catch (err) {
    showAlert(err.message || "Không thể phân tích video. Vui lòng thử lại.", "error");
  } finally {
    setLoading(false);
  }
});

// Init
loadConfig();
renderHistory();
