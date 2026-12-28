"""AI 直播控制台。

    python3 ai_live/server.py

控制台 http://127.0.0.1:8770 ，OBS 瀏覽器來源 http://127.0.0.1:8770/overlay
"""

from __future__ import annotations

import argparse
import json
import os
import queue
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from director import Director
from shop import VIDEO_NAME, Shop
from voice import make_voice

ROOT = Path(__file__).resolve().parent
PAGES = {
    "/": ("panel.html", "text/html"),
    "/overlay": ("overlay.html", "text/html"),
    "/products": ("products.html", "text/html"),
    "/panel.css": ("panel.css", "text/css"),
    "/common.js": ("common.js", "text/javascript"),
    "/panel.js": ("panel.js", "text/javascript"),
    "/products.js": ("products.js", "text/javascript"),
    "/overlay.js": ("overlay.js", "text/javascript"),
}


IMAGE_TYPES = {"webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg"}
HOST_TYPES = {**IMAGE_TYPES, "mp4": "video/mp4", "webm": "video/webm"}
VIDEO_TYPES = {"mp4": "video/mp4", "mov": "video/mp4", "webm": "video/webm"}


def load_config(path: Path) -> dict[str, Any]:
    cfg = json.loads((ROOT / "config.example.json").read_text("utf-8"))
    if path.exists():
        for key, value in json.loads(path.read_text("utf-8")).items():
            if isinstance(cfg.get(key), dict) and isinstance(value, dict):
                cfg[key].update(value)
            else:
                cfg[key] = value
    return cfg


class Handler(SimpleHTTPRequestHandler):
    server: "LiveServer"

    def log_message(self, fmt: str, *args: Any) -> None:
        pass

    def _send(self, code: int, body: bytes, kind: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", kind + ("" if kind.startswith(("audio", "image", "video")) else "; charset=utf-8"))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code: int, body: Any) -> None:
        self._send(code, json.dumps(body, ensure_ascii=False).encode(), "application/json")

    def _local(self) -> bool:
        """只接受本機頁面，避免你開著的其他網站偷偷操作控制台。"""
        port = self.server.server_address[1]
        allowed = {f"127.0.0.1:{port}", f"localhost:{port}"}
        origin = self.headers.get("Origin")
        return self.headers.get("Host") in allowed and (origin is None or urlparse(origin).netloc in allowed)

    def do_HEAD(self) -> None:  # noqa: N802
        self._json(405, {"error": "不支援"})

    def do_GET(self) -> None:  # noqa: N802
        if not self._local():
            return self._json(403, {"error": "只允許本機使用"})
        path = urlparse(self.path).path
        director = self.server.director
        if path in PAGES:
            name, kind = PAGES[path]
            return self._send(200, (ROOT / "static" / name).read_bytes(), kind)
        if path == "/api/state":
            return self._json(200, director.snapshot())
        if path == "/api/products":
            return self._json(200, self.server.shop.listing())
        if path == "/api/script":
            script = director.data_dir / "talk_script.txt"
            return self._json(200, {"text": script.read_text("utf-8") if script.exists() else ""})
        if m := re.fullmatch(r"/images/([\w-]+\.(webp|png|jpe?g))", path):
            image = director.data_dir / "images" / m.group(1)
            if image.is_file():
                return self._send(200, image.read_bytes(), IMAGE_TYPES[m.group(2)])
        if m := re.fullmatch(r"/host/([\w-]+\.(webp|png|jpg|mp4|webm))", path):
            media = director.data_dir / "host" / m.group(1)
            if media.is_file():
                return self._media(media, HOST_TYPES[m.group(2)])
        if path.startswith("/videos/") and (m := VIDEO_NAME.fullmatch(path[8:])):
            media = director.data_dir / "videos" / m.group(0)
            if media.is_file():
                return self._media(media, VIDEO_TYPES[m.group(1).lower()])
        if path == "/events":
            return self._events()
        if m := re.fullmatch(r"/audio/(\d+)\.wav", path):
            clip = director.clips.get(int(m.group(1)))
            if clip:
                return self._send(200, clip, "audio/wav")
        self._json(404, {"error": "找不到"})

    def _media(self, file: Path, kind: str) -> None:
        """支援分段讀取，瀏覽器才能從影片中間開始播；邊讀邊送，手機拍的大檔案也不會塞滿記憶體。"""
        size = file.stat().st_size
        m = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        partial = bool(m) and int(m.group(1)) < size
        start = int(m.group(1)) if partial else 0
        end = min(int(m.group(2) or size - 1), size - 1) if partial else size - 1
        left = max(0, end - start + 1)
        self.send_response(206 if partial else 200)
        self.send_header("Content-Type", kind)
        if partial:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(left))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            with file.open("rb") as f:
                f.seek(start)
                while left and (chunk := f.read(min(left, 256 * 1024))):
                    self.wfile.write(chunk)
                    left -= len(chunk)
        except ConnectionError:  # 換下一支影片時，瀏覽器會中途斷線
            self.close_connection = True

    def _events(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        q = self.server.director.subscribe()
        try:
            while not self.server.director.closing:
                try:
                    data = f"data: {json.dumps(q.get(timeout=10), ensure_ascii=False)}\n\n"
                except queue.Empty:
                    data = ": ping\n\n"
                self.wfile.write(data.encode())
                self.wfile.flush()
        except OSError:
            pass
        finally:
            self.server.director.unsubscribe(q)
            self.close_connection = True

    def _upload(self) -> None:
        """照片和影片直接把檔案當內容送來。這種內容類型，其他網站的頁面沒辦法偷偷送出。"""
        self.close_connection = True  # 被退回時剩下的內容不讀了
        try:
            q = parse_qs(urlparse(self.path).query)
            size = int(self.headers.get("Content-Length", 0))
            warning = self.server.shop.upload(q["key"][0], q["kind"][0], self.rfile, size)
            self.server.director.reload()
        except (ValueError, KeyError) as e:
            return self._json(400, {"error": f"缺少欄位 {e}" if isinstance(e, KeyError) else str(e)})
        except OSError as e:
            return self._json(500, {"error": f"檔案存不進去：{e.strerror or e}"})
        self._json(200, {"ok": True, "warning": warning})

    def do_POST(self) -> None:  # noqa: N802
        if self._local() and urlparse(self.path).path == "/api/upload" \
                and self.headers.get("Content-Type") == "application/octet-stream":
            return self._upload()
        if not self._local() or "application/json" not in self.headers.get("Content-Type", ""):
            self.close_connection = True
            return self._json(403, {"error": "只允許本機使用"})
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 <= size <= 20_000:
                self.close_connection = True
                raise ValueError("內容太長")
            body = json.loads(self.rfile.read(size) or b"{}")
            if not isinstance(body, dict):
                raise ValueError("格式不正確")
            handled = self._act(urlparse(self.path).path, body)
        except (ValueError, KeyError, TypeError) as e:
            return self._json(400, {"error": f"缺少欄位 {e}" if isinstance(e, KeyError) else str(e)})
        self._json(200, {"ok": True}) if handled else self._json(404, {"error": "找不到"})

    def _act(self, path: str, b: dict[str, Any]) -> bool:
        d = self.server.director
        actions = {
            "/api/start": lambda: d.start(b["mode"], b["platforms"]),
            "/api/stop": d.stop,
            "/api/skip": d.skip,
            "/api/reload": d.reload,
            "/api/say": lambda: d.say(b["text"]),
            "/api/chat": lambda: d.comment(b.get("author", ""), b["text"], str(b.get("platform", "manual"))[:20]),
            "/api/answer": lambda: d.answer(b["id"]),
            "/api/show": lambda: d.show(b.get("id")),
            "/api/caption": lambda: d.set_caption(b["text"]),
            "/api/approve": lambda: d.set_approve(b["value"]),
            "/api/review": lambda: d.review(b["id"], b["approve"] is True, b.get("text")),
            "/api/youtube": lambda: d.connect_youtube(b["url"], self.server.youtube_key)
            if b.get("url") else d.disconnect_youtube(),
        }
        if path in actions:
            actions[path]()
            return True
        shop = self.server.shop
        edits = {
            "/api/products/save": lambda: shop.save(b.get("key"), b["fields"], d.running and d.mode == "sell"),
            "/api/products/move": lambda: shop.move(b["key"], int(b["by"])),
            "/api/products/delete": lambda: shop.delete(b["key"]),
            "/api/products/delete_video": lambda: shop.delete_video(b["key"], b["name"]),
            "/api/trial": lambda: shop.set_trial(b["value"] is True),
            "/api/faq": lambda: shop.save_faq(b["faq"]),
        }
        if path not in edits:
            return False
        edits[path]()
        d.reload()  # 存檔後直播立刻用新資料
        return True


class LiveServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, port: int, director: Director, youtube_key: str = "") -> None:
        super().__init__(("127.0.0.1", port), Handler)
        self.director = director
        self.shop = Shop(director.data_dir)
        self.youtube_key = youtube_key


def main() -> None:
    parser = argparse.ArgumentParser(description="AI 直播控制台")
    parser.add_argument("--port", type=int, default=8770)
    shop = ROOT / "my_shop"  # 你自己的商店資料，不會進 git；沒有就用範例
    has_shop = (shop / "products.json").exists()
    parser.add_argument("--config", type=Path, default=(shop if has_shop else ROOT) / "config.json")
    parser.add_argument("--data", type=Path, default=shop if has_shop else ROOT / "data")
    args = parser.parse_args()

    try:
        cfg = load_config(args.config)
        voice, notice = make_voice(cfg)
        director = Director(cfg, args.data, voice, notice)
    except (OSError, ValueError) as e:
        raise SystemExit(f"設定有問題：{e}")
    key = os.environ.get(cfg["youtube"].get("api_key_env") or "", "")
    server = LiveServer(args.port, director, key)
    if cfg["youtube"].get("video_id"):
        try:
            director.connect_youtube(cfg["youtube"]["video_id"], key)
        except ValueError as e:
            print(f"YouTube 沒有連上：{e}")
    print(f"控制台：http://127.0.0.1:{args.port}")
    print(f"OBS 瀏覽器來源：http://127.0.0.1:{args.port}/overlay")
    print(f"商店資料：{args.data}")
    print(f"語音：{voice.name}　{notice}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已關閉")
    finally:
        director.close()


if __name__ == "__main__":
    main()
