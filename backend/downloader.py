import os
import re
import shutil
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import yt_dlp

ALLOWED_HOSTS = {
    "facebook.com",
    "www.facebook.com",
    "m.facebook.com",
    "mbasic.facebook.com",
    "web.facebook.com",
    "fb.watch",
    "www.fb.watch",
    "fb.com",
    "www.fb.com",
}


def validate_facebook_url(url: str) -> str:
    """Validate that the URL is a supported Facebook video/reel/watch URL."""
    cleaned = (url or "").strip()
    if not cleaned:
        raise ValueError("Vui lòng nhập đường dẫn video Facebook.")

    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Đường dẫn phải bắt đầu bằng http:// hoặc https://")

    host = (parsed.hostname or "").lower()
    if host not in ALLOWED_HOSTS and not host.endswith(".facebook.com"):
        raise ValueError("Chỉ hỗ trợ đường dẫn từ Facebook (facebook.com, fb.watch).")

    return cleaned


def _base_ydl_opts() -> Dict[str, Any]:
    opts: Dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "socket_timeout": 30,
        "retries": 3,
    }
    cookies_file = os.getenv("FB_COOKIES_FILE", "").strip()
    if cookies_file and Path(cookies_file).is_file():
        opts["cookiefile"] = cookies_file
    return opts


def _quality_label(height: int) -> Tuple[str, str]:
    """Return (short_badge, display_label) for a given video height."""
    if height >= 2160:
        return "4K", f"4K UHD ({height}p)"
    if height >= 1440:
        return "2K", f"2K QHD ({height}p)"
    if height >= 1080:
        return "FHD", f"Full HD ({height}p)"
    if height >= 720:
        return "HD", f"HD ({height}p)"
    return "SD", f"SD ({height}p)"


def _format_size(num_bytes: Optional[float]) -> Optional[str]:
    if not num_bytes or num_bytes <= 0:
        return None
    size = float(num_bytes)
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024:
            return f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} TB"


def _sanitize_filename(name: str) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|\r\n\t]+', " ", name or "facebook_video").strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    if not cleaned:
        cleaned = "facebook_video"
    return cleaned[:100].strip()


def extract_video_info(url: str) -> Dict[str, Any]:
    """Extract metadata and available quality options (up to 4K/2K/FHD) for a Facebook URL."""
    valid_url = validate_facebook_url(url)
    opts = {
        **_base_ydl_opts(),
        "skip_download": True,
    }

    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(valid_url, download=False)

    if not info:
        raise RuntimeError("Không thể trích xuất thông tin từ video này.")

    # Handle playlist/multi-video posts by taking the first entry if needed
    if "entries" in info and info["entries"]:
        info = next((e for e in info["entries"] if e), None)
        if not info:
            raise RuntimeError("Không tìm thấy video hợp lệ trong bài viết.")

    formats = info.get("formats") or []

    # Find best audio stream size for approximate merged size calculation
    audio_formats = [
        f for f in formats
        if f.get("acodec") not in (None, "none") and f.get("vcodec") in (None, "none")
    ]
    best_audio_size = max(
        ((f.get("filesize") or f.get("filesize_approx") or 0) for f in audio_formats),
        default=0,
    )

    # Group video formats by resolution height, picking the highest quality per height
    best_by_height: Dict[int, Dict[str, Any]] = {}
    for fmt in formats:
        vcodec = fmt.get("vcodec")
        if not vcodec or vcodec == "none":
            continue

        height = fmt.get("height") or 0
        if height <= 0:
            # Fallback: try parsing from format_note or resolution string
            res = str(fmt.get("resolution") or "")
            m = re.search(r"x(\d+)", res)
            if m:
                height = int(m.group(1))
        if height <= 0:
            continue

        acodec = fmt.get("acodec")
        has_audio = bool(acodec and acodec != "none")
        tbr = float(fmt.get("tbr") or fmt.get("vbr") or 0)
        fps = float(fmt.get("fps") or 0)
        is_mp4 = fmt.get("ext") == "mp4"
        score = (
            height,
            1 if has_audio else 0,
            fps,
            tbr,
            1 if is_mp4 else 0,
        )

        existing = best_by_height.get(height)
        if existing is None or score > existing["_score"]:
            raw_size = fmt.get("filesize") or fmt.get("filesize_approx") or 0
            approx_total = raw_size + (0 if has_audio else best_audio_size)
            badge, label = _quality_label(height)
            best_by_height[height] = {
                "_score": score,
                "format_id": str(fmt.get("format_id")),
                "height": height,
                "width": fmt.get("width"),
                "fps": int(fps) if fps else None,
                "badge": badge,
                "label": label,
                "ext": "mp4",
                "has_audio": has_audio,
                "requires_merge": not has_audio,
                "filesize_text": _format_size(approx_total),
                "vcodec": vcodec,
            }

    sorted_formats: List[Dict[str, Any]] = []
    for h in sorted(best_by_height.keys(), reverse=True):
        item = dict(best_by_height[h])
        item.pop("_score", None)
        sorted_formats.append(item)

    if not sorted_formats:
        # Fallback if Facebook returned only generic format without height
        sorted_formats.append(
            {
                "format_id": "best",
                "height": None,
                "width": None,
                "fps": None,
                "badge": "BEST",
                "label": "Chất lượng cao nhất (Tự động)",
                "ext": "mp4",
                "has_audio": True,
                "requires_merge": False,
                "filesize_text": None,
                "vcodec": None,
            }
        )

    highest = sorted_formats[0]

    return {
        "id": info.get("id"),
        "title": info.get("title") or "Video Facebook",
        "uploader": info.get("uploader") or info.get("channel") or "Facebook",
        "duration": info.get("duration"),
        "thumbnail": info.get("thumbnail"),
        "webpage_url": info.get("webpage_url") or valid_url,
        "highest_badge": highest.get("badge"),
        "highest_label": highest.get("label"),
        "formats": sorted_formats,
    }


@dataclass
class DownloadResult:
    file_path: Path
    download_filename: str
    temp_dir: Path


def download_video(url: str, format_id: str = "best") -> DownloadResult:
    """Download and merge the requested Facebook video quality into an MP4 file."""
    valid_url = validate_facebook_url(url)
    temp_dir = Path(tempfile.mkdtemp(prefix="fb_dl_"))

    try:
        fmt_selector = (
            "bestvideo+bestaudio/best"
            if not format_id or format_id == "best"
            else f"{format_id}+bestaudio/{format_id}/bestvideo+bestaudio/best"
        )

        outtmpl = str(temp_dir / "%(id)s.%(ext)s")
        opts: Dict[str, Any] = {
            **_base_ydl_opts(),
            "format": fmt_selector,
            "outtmpl": outtmpl,
            "merge_output_format": "mp4",
            "prefer_ffmpeg": True,
        }

        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(valid_url, download=True)
            if "entries" in info and info["entries"]:
                info = next((e for e in info["entries"] if e), info)

            prepared_path = Path(ydl.prepare_filename(info))
            mp4_candidate = prepared_path.with_suffix(".mp4")
            if mp4_candidate.is_file():
                final_file = mp4_candidate
            elif prepared_path.is_file():
                final_file = prepared_path
            else:
                files = [p for p in temp_dir.iterdir() if p.is_file()]
                if not files:
                    raise RuntimeError("Tải video thất bại: không tìm thấy tệp đầu ra.")
                final_file = max(files, key=lambda p: p.stat().st_size)

        title = _sanitize_filename(info.get("title") or "facebook_video")
        ext = final_file.suffix or ".mp4"
        download_filename = f"{title}{ext}"

        return DownloadResult(
            file_path=final_file,
            download_filename=download_filename,
            temp_dir=temp_dir,
        )
    except Exception:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise
