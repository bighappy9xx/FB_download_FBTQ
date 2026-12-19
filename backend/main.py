import os
import shutil
from pathlib import Path
from urllib.parse import quote

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from starlette.background import BackgroundTask

from downloader import download_video, extract_video_info

load_dotenv()

app = FastAPI(
    title="Facebook High-Quality Video Downloader API",
    description="API tải video Facebook chất lượng cao (FHD, 2K, 4K) với yt-dlp & ffmpeg.",
    version="1.0.0",
)

raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
allowed_origins = (
    ["*"]
    if raw_origins == "*"
    else [o.strip() for o in raw_origins.split(",") if o.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


class InfoRequest(BaseModel):
    url: str


@app.api_route("/health", methods=["GET", "HEAD"])
def health_check():
    ffmpeg_available = shutil.which("ffmpeg") is not None
    return {
        "status": "ok",
        "ffmpeg": ffmpeg_available,
    }


@app.post("/api/info")
def get_video_info(payload: InfoRequest):
    try:
        return extract_video_info(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Không thể lấy thông tin video. Video có thể là riêng tư hoặc đường dẫn không hợp lệ. ({exc})",
        ) from exc


def _cleanup_dir(path: Path) -> None:
    shutil.rmtree(path, ignore_errors=True)


@app.get("/api/download")
def download_facebook_video(
    url: str = Query(..., description="Đường dẫn video Facebook"),
    format_id: str = Query("best", description="ID chất lượng video hoặc 'best'"),
):
    try:
        result = download_video(url=url, format_id=format_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Lỗi khi tải hoặc ghép video: {exc}",
        ) from exc

    ascii_fallback = (
        result.download_filename.encode("ascii", "ignore").decode("ascii").strip()
        or "facebook_video.mp4"
    )
    utf8_encoded = quote(result.download_filename)

    headers = {
        "Content-Disposition": (
            f'attachment; filename="{ascii_fallback}"; '
            f"filename*=UTF-8''{utf8_encoded}"
        )
    }

    return FileResponse(
        path=result.file_path,
        media_type="video/mp4",
        headers=headers,
        background=BackgroundTask(_cleanup_dir, result.temp_dir),
    )


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
