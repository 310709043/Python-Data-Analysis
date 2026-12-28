"""商品管理：讀寫商店資料夾裡的 products.json、images/ 和 videos/。

每次存檔前先把舊檔備份成 products.json.bak；網頁沒有列出的欄位（例如 show）原樣保留。
"""

from __future__ import annotations

import json
import os
import re
import secrets
import shutil
import struct
import threading
from pathlib import Path
from typing import Any, BinaryIO, Callable, Optional

SAMPLE = Path(__file__).resolve().parent / "data"
VIDEO_NAME = re.compile(r"[A-Za-z0-9_-]+\.(mp4|webm|mov)", re.IGNORECASE)
CODE = re.compile(r"[A-Za-z0-9_-]{1,20}")
IMAGE_LIMIT = 15 * 1024 * 1024
VIDEO_LIMIT = 500 * 1024 * 1024
HEVC = "這支影片是 HEVC 格式，OBS 可能播不出來。iPhone 請到「設定 → 相機 → 格式」改成「最相容」再重拍。"


def key_of(p: dict[str, Any]) -> str:
    return str(p.get("code") or p.get("name") or "")


def product_videos(folder: Path, product: Optional[dict[str, Any]], codes: set[str]) -> list[str]:
    """款號 03 的影片是 03.mp4，或依序播放的 03-1.mp4、03-2.mp4。"""
    code = str((product or {}).get("code") or "")
    if not code or not folder.is_dir():
        return []
    # 另一款的款號剛好是 03-1 時，那支影片算它的
    others = tuple(c for c in codes if c.startswith(code + "-"))
    names = [
        f.name for f in folder.iterdir()
        if VIDEO_NAME.fullmatch(f.name) and (f.stem == code or f.stem.startswith(code + "-"))
        and not any(f.stem == c or f.stem.startswith(c + "-") for c in others)
    ]
    return sorted(names, key=lambda n: (len(n), n))  # 03-2 要排在 03-10 前面


# ---- 檢查欄位 ----

def _text(label: str, limit: int, required: bool = False) -> Callable[[Any], str]:
    def check(value: Any) -> str:
        value = re.sub(r"\s+", " ", str(value or "")).strip()
        if required and not value:
            raise ValueError(f"請填{label}")
        if len(value) > limit:
            raise ValueError(f"{label}最多 {limit} 個字")
        return value
    return check


def _number(label: str, low: int) -> Callable[[Any], Optional[int]]:
    def check(value: Any) -> Optional[int]:
        if value is None or value == "":
            return None
        if isinstance(value, bool) or not isinstance(value, (int, float)) or value != int(value):
            raise ValueError(f"{label}要填整數")
        if not low <= value <= 999_999:
            raise ValueError(f"{label}要在 {low} 到 999999 之間")
        return int(value)
    return check


def _list(label: str, count: int, limit: int) -> Callable[[Any], list[str]]:
    def check(value: Any) -> list[str]:
        if not isinstance(value, list):
            raise ValueError(f"{label}格式不正確")
        items = [i for i in (_text(label, limit)(v) for v in value) if i]
        if len(items) > count:
            raise ValueError(f"{label}最多 {count} 項")
        return list(dict.fromkeys(items))
    return check


def _code(value: Any) -> str:
    value = str(value or "").strip()
    if not CODE.fullmatch(value):
        raise ValueError("款號只能用英文、數字、- 和 _，最多 20 個字")
    return value


def _specs(value: Any) -> dict[str, str]:
    if not isinstance(value, dict) or len(value) > 10:
        raise ValueError("規格格式不正確，最多 10 項")
    return {_text("規格名稱", 10, True)(k): _text("規格內容", 80, True)(v) for k, v in value.items()}


FIELDS: dict[str, Callable[[Any], Any]] = {
    "code": _code,
    "name": _text("品名", 40, True),
    "aliases": _list("別名", 20, 20),
    "price": _number("售價", 1),
    "original_price": _number("原價", 1),
    "stock": _number("庫存", 0),
    "unit": _text("單位", 4),
    "shipping": _text("運送方式", 100),
    "specs": _specs,
    "selling_points": _list("介紹稿", 10, 150),
    "hidden": bool,
}


# ---- 檢查檔案 ----

def image_kind(head: bytes) -> str:
    if head.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    raise ValueError("照片只支援 JPG、PNG、WebP。iPhone 的 HEIC 請先另存成 JPG")


def video_kind(file: Path) -> tuple[str, str]:
    """回傳 (副檔名, 提醒)。只看檔案內容，不相信檔名。"""
    size = file.stat().st_size
    with file.open("rb") as f:
        head = f.read(12)
        if head.startswith(b"\x1aE\xdf\xa3"):
            return "webm", ""
        if head[4:8] not in (b"ftyp", b"moov", b"wide", b"mdat", b"free"):
            raise ValueError("影片只支援 MP4、MOV、WebM")
        at = 0
        while at + 8 <= size:  # 逐一走過最外層的區塊，找到記錄編碼的 moov
            f.seek(at)
            length, kind = struct.unpack(">I4s", f.read(8))
            if length == 1:
                extra = f.read(8)
                length = struct.unpack(">Q", extra)[0] if len(extra) == 8 else 0
            elif length == 0:
                length = size - at
            if length < 8 or at + length > size:
                break
            if kind == b"moov":
                f.seek(at)
                moov = f.read(min(length, 32 * 1024 * 1024))
                return ("mov" if head[8:10] == b"qt" else "mp4"), (HEVC if b"hvc1" in moov or b"hev1" in moov else "")
            at += length
    raise ValueError("影片檔不完整，請重新傳一次")


class Shop:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self.file = data_dir / "products.json"
        self.lock = threading.RLock()

    @property
    def editable(self) -> bool:
        return self.data_dir.resolve() != SAMPLE  # 範例資料在 git 裡，不能寫進真實價格

    def read(self) -> dict[str, Any]:
        return json.loads(self.file.read_text("utf-8"))

    def _write(self, raw: dict[str, Any]) -> None:
        if not self.editable:
            raise ValueError("目前用的是範例資料。請先把 data 資料夾複製成 my_shop，再重新啟動")
        tmp = self.file.with_name("products.json.tmp")
        tmp.write_text(json.dumps(raw, ensure_ascii=False, indent=2) + "\n", "utf-8")
        shutil.copyfile(self.file, self.file.with_name("products.json.bak"))
        os.replace(tmp, self.file)

    @staticmethod
    def _index(raw: dict[str, Any], key: Any) -> int:
        for i, p in enumerate(raw["products"]):
            if key and key_of(p) == key:
                return i
        raise ValueError("找不到這款商品，可能已經刪除，請重新整理頁面")

    def listing(self) -> dict[str, Any]:
        with self.lock:
            raw = self.read()
        products = raw.get("products", [])
        codes = {str(p.get("code") or "") for p in products}
        return {
            "editable": self.editable,
            "trial": bool(raw.get("trial")),
            "faq": raw.get("faq", []),
            "products": [{
                **p, "key": key_of(p),
                "videos": product_videos(self.data_dir / "videos", p, codes),
                "show_ready": bool(p.get("show")) and (self.data_dir / "host" / p["show"]["video"]).is_file(),
            } for p in products],
        }

    # ---- 商品 ----

    def save(self, key: Optional[str], fields: Any, live: bool = False) -> dict[str, Any]:
        """key 是空的就新增；只更新有給的欄位。live：正在帶貨直播。"""
        if not isinstance(fields, dict) or not fields:
            raise ValueError("沒有要更新的內容")
        if unknown := set(fields) - set(FIELDS):
            raise ValueError(f"不能修改的欄位：{'、'.join(sorted(map(str, unknown)))}")
        clean = {k: FIELDS[k](v) for k, v in fields.items()}
        with self.lock:
            raw = self.read()
            products = raw.setdefault("products", [])
            if key:
                old = products[self._index(raw, key)]
                if old.get("code") and clean.get("code", old["code"]) != old["code"]:
                    raise ValueError("款號和影片檔名綁在一起，建立後不能改")
            else:
                if "code" not in clean or "name" not in clean:
                    raise ValueError("新商品要有款號和品名")
                old = {"price": None, "stock": None, "unit": "件", "specs": {}, "selling_points": [], "aliases": []}
            new = {**old, **clean}
            for p in products:
                if p is old:
                    continue
                if new.get("code") and str(p.get("code") or "") == new["code"]:
                    raise ValueError(f"款號 {new['code']} 已經有了")
                if p["name"] == new["name"]:
                    raise ValueError(f"已經有同名的商品：{new['name']}")
            if new.get("original_price") and new["price"] and new["original_price"] <= new["price"]:
                raise ValueError("原價要比售價高；沒有特價就把原價留空")
            if live and new["price"] is None and not new.get("hidden"):
                raise ValueError("直播中的商品一定要有售價；要停賣請按下架")
            if key:
                old.clear()
                old.update(new)
            else:
                products.append(new)
            self._write(raw)
            return new

    def move(self, key: str, by: int) -> None:
        with self.lock:
            raw = self.read()
            i = self._index(raw, key)
            j = i + (1 if by > 0 else -1)
            if 0 <= j < len(raw["products"]):
                raw["products"][i], raw["products"][j] = raw["products"][j], raw["products"][i]
                self._write(raw)

    def delete(self, key: str) -> None:
        with self.lock:
            raw = self.read()
            raw["products"].pop(self._index(raw, key))
            self._write(raw)

    def set_trial(self, value: bool) -> None:
        with self.lock:
            raw = self.read()
            missing = [p["name"] for p in raw.get("products", []) if p.get("price") is None and not p.get("hidden")]
            if not value and missing:
                raise ValueError(f"還沒填售價：{'、'.join(missing)}")
            raw["trial"] = bool(value)
            self._write(raw)

    def save_faq(self, faq: Any) -> None:
        if not isinstance(faq, list) or len(faq) > 50 or not all(isinstance(f, dict) for f in faq):
            raise ValueError("常見問答格式不正確，最多 50 則")
        clean = []
        for f in faq:
            words = _list("關鍵字", 20, 20)(f.get("keywords"))
            if not words:
                raise ValueError("每則問答至少要有一個關鍵字")
            clean.append({"keywords": words, "answer": _text("回答", 200, True)(f.get("answer"))})
        with self.lock:
            raw = self.read()
            raw["faq"] = clean
            self._write(raw)

    # ---- 照片與影片 ----

    def upload(self, key: str, kind: str, stream: BinaryIO, size: int) -> str:
        """存好檔案，回傳要給使用者看的提醒（沒有就是空字串）。"""
        limit = {"image": IMAGE_LIMIT, "video": VIDEO_LIMIT}.get(kind)
        if not limit:
            raise ValueError("不支援的檔案類型")
        if not 0 < size <= limit:
            raise ValueError(f"檔案太大，最多 {limit // 1024 // 1024} MB" if size > 0 else "檔案是空的")
        if not self.editable:
            raise ValueError("目前用的是範例資料。請先把 data 資料夾複製成 my_shop，再重新啟動")
        with self.lock:
            product = self.read()["products"][self._index(self.read(), key)]
        code = str(product.get("code") or "")
        if not CODE.fullmatch(code):
            raise ValueError("要先填款號，才能放照片和影片")
        folder = self.data_dir / f"{kind}s"
        folder.mkdir(exist_ok=True)
        tmp = folder / f".upload-{secrets.token_hex(6)}"
        try:
            with tmp.open("wb") as out:
                left = size
                while left:
                    chunk = stream.read(min(left, 256 * 1024))
                    if not chunk:
                        raise ValueError("上傳中斷，請再試一次")
                    out.write(chunk)
                    left -= len(chunk)
            if kind == "image":
                with tmp.open("rb") as f:
                    ext = image_kind(f.read(16))
                name = f"{code}-{secrets.token_hex(3)}.{ext}"  # 換新檔名，直播畫面才會更新
                with self.lock:
                    raw = self.read()
                    target = raw["products"][self._index(raw, key)]
                    os.replace(tmp, folder / name)
                    target["image"] = name
                    self._write(raw)
                return ""
            ext, warning = video_kind(tmp)
            with self.lock:
                codes = {str(p.get("code") or "") for p in self.read()["products"]}
                used = {f.stem for f in folder.iterdir()} | codes
                n = next(i for i in range(1, 10_000) if f"{code}-{i}" not in used)
                os.replace(tmp, folder / f"{code}-{n}.{ext}")
            return warning
        finally:
            tmp.unlink(missing_ok=True)

    def delete_video(self, key: str, name: str) -> None:
        with self.lock:
            raw = self.read()
            product = raw["products"][self._index(raw, key)]
            codes = {str(p.get("code") or "") for p in raw["products"]}
            if name not in product_videos(self.data_dir / "videos", product, codes):
                raise ValueError("找不到這支影片")
            (self.data_dir / "videos" / name).unlink()
