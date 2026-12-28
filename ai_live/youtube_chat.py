"""用 YouTube 官方 API 讀取直播留言。"""

from __future__ import annotations

import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from typing import Any, Callable, Optional

API = "https://www.googleapis.com/youtube/v3"
DAILY_UNITS = 9000  # 免費額度每天 10,000，留一點給其他呼叫
UNITS_PER_POLL = 5


def parse_video_id(value: str) -> str:
    value = value.strip()
    m = re.search(r"(?:v=|youtu\.be/|/live/|/video/)([\w-]{11})", value)
    if m:
        return m.group(1)
    if re.fullmatch(r"[\w-]{11}", value):
        return value
    raise ValueError("看不懂這個 YouTube 網址，請貼上直播的觀看網址或 11 碼影片 ID")


def poll_interval(planned_hours: float) -> float:
    """讓免費額度撐完整場直播的最短間隔（秒）。"""
    hours = min(max(planned_hours, 0.1), 24)
    return hours * 3600 * UNITS_PER_POLL / DAILY_UNITS


class Fatal(Exception):
    """重試也沒用的錯誤。"""


class YouTubeChat(threading.Thread):
    def __init__(
        self,
        video_id: str,
        key: str,
        planned_hours: float,
        on_comment: Callable[[str, str], Any],
        on_status: Callable[[str], Any],
        api: str = API,
    ) -> None:
        super().__init__(daemon=True)
        self.video_id, self.key, self.api = video_id, key, api
        self.interval = poll_interval(planned_hours)
        self.on_comment, self.on_status = on_comment, on_status
        self.stopped = threading.Event()

    def stop(self) -> None:
        self.stopped.set()

    def _get(self, path: str, **params: str) -> dict[str, Any]:
        url = f"{self.api}/{path}?{urllib.parse.urlencode(params)}"
        # 金鑰放在標頭，不會跟著網址出現在錯誤訊息裡
        req = urllib.request.Request(url, headers={"X-Goog-Api-Key": self.key})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                return json.load(res)
        except urllib.error.HTTPError as e:
            try:
                err = json.load(e)["error"]
                reason = (err.get("errors") or [{}])[0].get("reason", "")
            except Exception:
                reason = ""
            if reason in ("rateLimitExceeded", "userRateLimitExceeded") or e.code >= 500 or e.code == 429:
                raise
            messages = {
                "quotaExceeded": "YouTube API 今天的免費額度用完了，太平洋時間午夜會重置",
                "liveChatEnded": "直播已結束",
                "liveChatDisabled": "這場直播關閉了聊天室",
            }
            raise Fatal(messages.get(reason, f"YouTube 拒絕了要求（{e.code} {reason}），請檢查 API 金鑰")) from None

    def _chat_id(self) -> str:
        items = self._get("videos", part="liveStreamingDetails", id=self.video_id).get("items", [])
        chat_id = items[0].get("liveStreamingDetails", {}).get("activeLiveChatId") if items else None
        if not chat_id:
            raise Fatal("找不到進行中的聊天室，請確認已經開播而且聊天室有開")
        return chat_id

    def run(self) -> None:
        since = datetime.now(timezone.utc)
        chat_id: Optional[str] = None
        token, failures = "", 0
        while not self.stopped.is_set():
            wait = self.interval
            try:
                if chat_id is None:
                    self.on_status("連線中")
                    chat_id = self._chat_id()
                params = {"part": "snippet,authorDetails", "liveChatId": chat_id, "maxResults": "200"}
                if token:
                    params["pageToken"] = token
                page = self._get("liveChat/messages", **params)
                token = page.get("nextPageToken", token)
                wait = max(wait, page.get("pollingIntervalMillis", 0) / 1000)
                for item in page.get("items", []):
                    snippet = item.get("snippet", {})
                    text = snippet.get("displayMessage")
                    posted = datetime.fromisoformat(snippet["publishedAt"].replace("Z", "+00:00")[:19] + "+00:00")
                    if text and posted >= since.replace(microsecond=0) and not self.stopped.is_set():
                        self.on_comment(item.get("authorDetails", {}).get("displayName", "觀眾"), text)
                failures = 0
                self.on_status(f"已連線，每 {wait:.0f} 秒讀一次留言")
            except Fatal as e:
                self.on_status(f"已停止：{e}")
                return
            except Exception as e:  # 網路不穩：等久一點再試，不要讓整場直播停掉
                failures += 1
                wait = max(wait, min(120, 5 * 2**min(failures, 5)))
                self.on_status(f"連線不穩（{type(e).__name__}），{wait:.0f} 秒後重試")
            self.stopped.wait(wait)
