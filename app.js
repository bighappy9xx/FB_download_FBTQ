const STORAGE_API_KEY = "fb_dl_api_base_url";

let defaultConfigApiUrl = "";
let activeApiUrl = "";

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
  label.textContent = isLoading ? "Đang xử lý..." : "Tải xuống";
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
  if (b === "4k") return "q-4k";
  if (b === "2k") return "q-2k";
  if (b === "fhd") return "q-fhd";
  if (b === "hd") return "q-hd";
  return "q-sd";
}

function setStatus(state, text) {
  serverStatusEl.className = `status-dot-wrap ${state}`;
  serverStatusTextEl.textContent = text;
}

async function loadConfig() {
  try {
    const res = await fetch("config.json", { cache: "no-store" });
    if (res.ok) {
      const cfg = await res.json();
      defaultConfigApiUrl = normalizeBaseUrl(cfg.apiBaseUrl);
      if (cfg.officeName) {
        document.getElementById("app-title").innerHTML = `${cfg.officeName} <strong>FB</strong>`;
      }
    }
  } catch {
    // Ignore if running directly from file://
  }

  const saved = normalizeBaseUrl(localStorage.getItem(STORAGE_API_KEY));
  activeApiUrl = saved || defaultConfigApiUrl;
  apiUrlInput.value = activeApiUrl;

  if (activeApiUrl) {
    await checkServerHealth();
  } else {
    setStatus("offline", "Chưa gắn API");
  }
}

async function checkServerHealth() {
  if (!activeApiUrl) {
    setStatus("offline", "Chưa gắn API");
    return false;
  }

  setStatus("", "Đang kết nối server...");
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    const res = await fetch(`${activeApiUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error();
    setStatus("online", "Server Online");
    return true;
  } catch {
    setStatus("offline", "Mất kết nối API");
    return false;
  }
}

function triggerDownload(url, formatId, labelText) {
  if (!activeApiUrl) {
    showAlert("Chưa cấu hình Backend API. Nhấn biểu tượng ⚙️ góc phải để nhập URL Backend.", "error");
    settingsPanel.classList.remove("hidden");
    return;
  }

  const params = new URLSearchParams({
    url,
    format_id: formatId || "best",
  });

  showAlert(
    `Đang chuẩn bị file MP4 (${labelText}). Trình duyệt sẽ tự động tải về ngay...`,
    "info"
  );

  const link = document.createElement("a");
  link.href = `${activeApiUrl}/api/download?${params.toString()}`;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function renderVideoInfo(data, originalUrl) {
  videoThumb.src = data.thumbnail || "";
  videoThumb.alt = data.title || "Video Facebook";

  const dur = formatDuration(data.duration);
  if (dur) {
    videoDuration.textContent = dur;
    videoDuration.classList.remove("hidden");
  } else {
    videoDuration.classList.add("hidden");
  }

  highestBadge.textContent = data.highest_badge || "BEST";
  highestBadge.className = `q-badge ${badgeClass(data.highest_badge)}`;
  videoUploader.textContent = data.uploader || "Facebook";
  videoTitle.textContent = data.title || "Video Facebook";

  const highestFormat = (data.formats && data.formats[0]) || {
    format_id: "best",
    label: "Chất lượng cao nhất",
  };
  downloadBestLabel.textContent = `Tải cao nhất (${highestFormat.label})`;
  downloadBestBtn.onclick = () =>
    triggerDownload(originalUrl, highestFormat.format_id, highestFormat.label);

  formatsList.innerHTML = "";
  (data.formats || []).forEach((fmt) => {
    const tr = document.createElement("tr");
    const fpsText = fmt.fps ? ` · ${fmt.fps}fps` : "";
    const mergeNote = fmt.requires_merge ? " (Ghép Audio)" : "";

    tr.innerHTML = `
      <td>
        <span class="q-badge ${badgeClass(fmt.badge)}">${fmt.badge}</span>
        <strong> ${fmt.label}</strong>
      </td>
      <td>MP4${fpsText}${mergeNote}</td>
      <td>${fmt.filesize_text || "—"}</td>
      <td class="text-right">
        <button class="btn-dl-row" type="button">Tải xuống</button>
      </td>
    `;

    tr.querySelector("button").addEventListener("click", () => {
      triggerDownload(originalUrl, fmt.format_id, fmt.label);
    });

    formatsList.appendChild(tr);
  });

  resultCard.classList.remove("hidden");
  resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Events
toggleSettingsBtn.addEventListener("click", () => {
  settingsPanel.classList.remove("hidden");
});

closeSettingsBtn.addEventListener("click", () => {
  settingsPanel.classList.add("hidden");
});

settingsPanel.addEventListener("click", (e) => {
  if (e.target === settingsPanel) {
    settingsPanel.classList.add("hidden");
  }
});

saveApiBtn.addEventListener("click", async () => {
  const val = normalizeBaseUrl(apiUrlInput.value);
  if (!val) {
    showAlert("Vui lòng nhập URL Backend hợp lệ.", "error");
    return;
  }
  activeApiUrl = val;
  localStorage.setItem(STORAGE_API_KEY, val);
  const ok = await checkServerHealth();
  if (ok) {
    settingsPanel.classList.add("hidden");
    showAlert("Đã kết nối thành công tới Backend API!", "success");
  } else {
    showAlert("Không kết nối được tới Backend URL này.", "error");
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
    showAlert("Hãy nhấn Ctrl+V (hoặc Cmd+V) để dán liên kết.", "info");
  }
});

analyzeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideAlert();

  const fbUrl = fbUrlInput.value.trim();
  if (!fbUrl) {
    showAlert("Vui lòng dán liên kết video Facebook.", "error");
    return;
  }

  if (!activeApiUrl) {
    settingsPanel.classList.remove("hidden");
    showAlert(
      "Chưa có Backend API để xử lý tải video. Hãy chạy backend và nhập URL vào cài đặt (⚙️) hoặc file config.json.",
      "error"
    );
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
    showAlert(err.message || "Không thể lấy thông tin video. Vui lòng thử lại.", "error");
  } finally {
    setLoading(false);
  }
});

loadConfig();
