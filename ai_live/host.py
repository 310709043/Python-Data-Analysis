"""擬真數位人：直播時播放事先做好的說話影片。

影片放在商店資料夾的 host/：

    idle.webm 或 idle.mp4    沒說話時循環播放（沒有的話用 host.jpg / png / webp 照片）
    <台詞編號>.webm 或 .mp4   某一句台詞的說話影片，要含聲音
    show-03.mp4 等            起身拿商品的展示片段，在 products.json 的 "show" 指定
    lines.json               台詞編號、內容、秒數，由 host_lines.py 產生

編號由台詞內容算出來。價格或文案一改，編號就變，舊影片自動停用，不會播出過期的內容；
沒有影片的台詞改用一般語音，搭配待機畫面。
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any, Optional

VIDEO = (".webm", ".mp4")
PHOTO = (".jpg", ".png", ".webp")


def line_id(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()[:12]


class Host:
    def __init__(self, folder: Path) -> None:
        self.folder = folder
        self.reload()

    def reload(self) -> None:
        index = self.folder / "lines.json"
        self.lines: dict[str, dict] = json.loads(index.read_text("utf-8")) if index.exists() else {}
        self.idle = self._find("idle", VIDEO) or self._find("host", PHOTO)

    def _find(self, stem: str, kinds: tuple[str, ...]) -> Optional[str]:
        return next((stem + k for k in kinds if (self.folder / (stem + k)).is_file()), None)

    def show(self, text: str, product: Optional[dict[str, Any]]) -> Optional[tuple[str, float]]:
        """這句是不是這款商品的展示片段；檔案不在或沒有待機畫面就不播。"""
        show = (product or {}).get("show")
        if not show or show["text"] != text or not self.idle or not (self.folder / show["video"]).is_file():
            return None
        return show["video"], float(show["seconds"])

    def clip(self, text: str) -> Optional[tuple[str, float]]:
        """這句台詞的影片檔名與秒數。沒有待機畫面時不啟用，避免卡通和真人混在一起。"""
        key = line_id(text)
        name = self._find(key, VIDEO) if self.idle and key in self.lines else None
        return (name, float(self.lines[key]["seconds"])) if name else None
