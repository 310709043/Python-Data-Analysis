"""直播流程：輪流講稿、回答留言、管理待審回答。

sell   帶貨：輪流介紹商品，穿插回答留言
auto   自動內容台：輪播 data/content/*.txt 與新聞標題
assist 真人＋AI 助手：AI 不出聲，只在控制台給建議回答、在畫面上顯示字幕
"""

from __future__ import annotations

import html
import queue
import re
import threading
import time
import urllib.request
import xml.etree.ElementTree as ET
from collections import OrderedDict, deque
from pathlib import Path
from typing import Any, Generator, Optional

from brain import Brain, Reply, is_question
from host import Host
from shop import key_of, product_videos
from voice import SilentVoice
from youtube_chat import YouTubeChat, parse_video_id

MODES = ("sell", "auto", "assist")
PLATFORMS = ("youtube", "tiktok", "facebook", "instagram", "shopee")
TIKTOK_RULE = (
    "TikTok 的賣家規範禁止在直播中使用 AI 語音，AI 自動運作的直播也可能失去營利資格。"
    "TikTok 請改用「真人＋AI 助手」模式，或先取消勾選 TikTok。"
)
MAX_ANSWERS_IN_A_ROW = 3
PENDING_SECONDS = 180
REPEAT_SECONDS = 45
FEED_SECONDS = 1800


def split_text(text: str, limit: int = 110) -> list[str]:
    """空行分段；太長的段落在句尾切開，避免一段講太久插不進留言。"""
    out: list[str] = []
    for para in re.split(r"\n\s*\n", text):
        buf = ""
        for sentence in re.findall(r"[^。！？!?\n]+[。！？!?]*", para):
            sentence = sentence.strip()
            if buf and len(buf) + len(sentence) > limit:
                out.append(buf)
                buf = ""
            buf += sentence
        if buf:
            out.append(buf)
    return out


def read_feed(url: str, limit: int = 8) -> list[str]:
    """只取標題，不轉載內文。"""
    if not url.startswith(("http://", "https://")):
        raise ValueError("新聞來源要是 http(s) 網址")
    req = urllib.request.Request(url, headers={"User-Agent": "ai-live/1.0"})
    with urllib.request.urlopen(req, timeout=15) as res:
        root = ET.fromstring(res.read(2_000_000))
    titles = [
        re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", t.text or ""))).strip()
        for node in root.iter() if node.tag.rsplit("}", 1)[-1] in ("item", "entry")
        for t in node if t.tag.rsplit("}", 1)[-1] == "title"
    ]
    return [t for t in titles if t][:limit]


class Director:
    def __init__(self, cfg: dict[str, Any], data_dir: Path, voice: Any = None, notice: str = "") -> None:
        self.cfg = cfg
        self.data_dir = data_dir
        self.brain = Brain(cfg, data_dir)
        self.host = Host(data_dir / "host")
        self.voice = voice or SilentVoice()
        self.gap = float(cfg.get("gap_seconds", 1.5))
        self.lock = threading.RLock()
        self.wake = threading.Condition(self.lock)
        self.subscribers: list[queue.Queue] = []

        self.running = False
        self.closing = False
        self.mode = cfg.get("mode", "sell")
        self.platforms = [p for p in cfg.get("platforms", []) if p in PLATFORMS]
        self.approve = bool(cfg.get("approve_ai_replies", True))
        self.notice = notice
        self.error = ""

        self.ids = 0
        self.epoch = 0  # 每次開始／停止加一，讓舊場次的工作自動作廢
        self.skipping = False
        self.current: Optional[dict[str, Any]] = None
        self.product: Optional[dict[str, Any]] = None
        self.context = ""
        self.shown: Optional[dict[str, Any]] = None
        self.caption = ""
        self.chat: deque[dict[str, Any]] = deque(maxlen=200)
        self.answers: deque[dict[str, Any]] = deque()
        self.pending: list[dict[str, Any]] = []
        self.recent: dict[str, float] = {}
        self.audio: OrderedDict[str, tuple[Optional[bytes], float]] = OrderedDict()
        self.clips: OrderedDict[int, bytes] = OrderedDict()

        self.questions: queue.Queue = queue.Queue(maxsize=30)
        self.youtube: Optional[YouTubeChat] = None
        self.youtube_status = "未連接"
        self.headlines: list[str] = []
        self.feeds_at = float("-inf")

        self.script: Optional[Generator[tuple[str, Optional[dict[str, Any]]], Optional[bool], None]] = None
        self.upcoming: Optional[tuple[str, Optional[dict[str, Any]]]] = None
        self.upcoming_version = 0
        self.script_lock = threading.Lock()
        self.synth_lock = threading.Lock()

        for target in (self._speak_loop, self._think_loop, self._prepare_loop):
            threading.Thread(target=target, daemon=True).start()

    # ---- 對外狀態 ----

    def _id(self) -> int:
        self.ids += 1
        return self.ids

    def snapshot(self) -> dict[str, Any]:
        with self.lock:
            now = time.monotonic()
            cur = None
            if self.current:
                cur = {k: v for k, v in self.current.items() if k != "started"}
                cur["elapsed"] = round(now - self.current["started"], 2)
            product = None
            if self.running and self.mode == "sell":
                product = (self.current or {}).get("product") or self.product
            codes = {str(p.get("code") or "") for p in [*self.brain.products, *self.brain.hidden]}
            return {
                "host_name": self.cfg.get("host_name", ""),
                "trial": self.brain.trial,
                "idle": f"/host/{self.host.idle}" if self.host.idle else None,
                "theme": self.cfg.get("theme", {}),
                "running": self.running,
                "mode": self.mode,
                "platforms": self.platforms,
                "approve": self.approve,
                "voice": self.voice.name,
                "llm": self.brain.llm.model if self.brain.llm.enabled else "",
                "notice": self.notice,
                "error": self.error,
                "current": cur,
                "product": product,
                "videos": [f"/videos/{n}" for n in product_videos(self.data_dir / "videos", product, codes)],
                "shown": self.shown,
                "caption": self.caption,
                "chat": list(self.chat)[-60:],
                "answers": list(self.answers),
                "pending": [{k: v for k, v in p.items() if k != "at"} for p in self.pending],
                "youtube": self.youtube_status,
            }

    def _changed(self) -> None:
        snap = self.snapshot()
        for q in list(self.subscribers):
            while True:  # 每則都是完整狀態，塞車時只留最新的
                try:
                    q.put_nowait(snap)
                    break
                except queue.Full:
                    try:
                        q.get_nowait()
                    except queue.Empty:
                        pass

    def subscribe(self) -> queue.Queue:
        with self.lock:
            q: queue.Queue = queue.Queue(maxsize=4)
            q.put(self.snapshot())
            self.subscribers.append(q)
            return q

    def unsubscribe(self, q: queue.Queue) -> None:
        with self.lock:
            if q in self.subscribers:
                self.subscribers.remove(q)

    # ---- 控制 ----

    def start(self, mode: str, platforms: list[str]) -> None:
        if mode not in MODES:
            raise ValueError("不支援的模式")
        if not isinstance(platforms, list) or any(p not in PLATFORMS for p in platforms):
            raise ValueError("不支援的平台")
        if mode != "assist" and "tiktok" in platforms:
            raise ValueError(TIKTOK_RULE)
        if mode == "sell" and not self.brain.products:
            raise ValueError("還沒有商品，請先編輯 products.json")
        missing = [p["name"] for p in self.brain.products if p["price"] is None]
        if mode == "sell" and missing:
            raise ValueError(f"這些商品還沒填價格，不能開播：{'、'.join(missing)}")
        with self.wake:
            self._reset()
            self.mode, self.platforms, self.running, self.error = mode, platforms, True, ""
            self.wake.notify_all()
            self._changed()

    def stop(self) -> None:
        with self.wake:
            self._reset()
            self.running = False
            self.wake.notify_all()
            self._changed()

    def _mark(self, entry: dict[str, Any], status: str) -> None:
        question = entry.get("question")
        for item in self.chat:
            if question and item["id"] == question["id"]:
                item["status"] = status

    def _reset(self) -> None:
        self.epoch += 1
        for entry in [*self.answers, *self.pending]:
            self._mark(entry, "")
        self.current = self.product = self.shown = None
        self.context = self.caption = ""
        self.answers.clear()
        self.pending.clear()
        self.recent.clear()

    def close(self) -> None:
        self.disconnect_youtube()
        with self.wake:
            self.closing = True
            self.epoch += 1
            self.wake.notify_all()

    def skip(self) -> None:
        with self.wake:
            if self.current:
                self.skipping = True
                self.wake.notify_all()

    def set_approve(self, value: bool) -> None:
        with self.lock:
            self.approve = bool(value)
            self._changed()

    def reload(self) -> None:
        """重新讀商店資料。直播中也能用：還沒說出口的舊價格、舊答案都會換掉。"""
        self.brain.reload()
        self.host.reload()
        with self.lock:
            self.feeds_at = float("-inf")
            self.product = self._fresh(self.product)
            if self.current and self.current.get("product"):
                self.current["product"] = self._fresh(self.current["product"])
            for entry in [e for e in self.answers if e["question"] and e["source"] != "llm"]:
                reply = self.brain.rule_reply(entry["question"]["text"], self.product)
                if reply:
                    entry.update(text=reply.text, product=reply.product)
                else:
                    self.answers.remove(entry)
                    self._mark(entry, "資料改了，請真人回覆")
            for queue_ in (self.answers, self.pending):  # AI 照舊資料寫的數字不能再用
                for entry in [e for e in queue_ if e["source"] == "llm" and re.search(r"\d", e["text"])]:
                    queue_.remove(entry)
                    self._mark(entry, "資料改了，請重新回答")
            self._changed()

    def _fresh(self, product: Optional[dict[str, Any]]) -> Optional[dict[str, Any]]:
        """同一款商品的最新資料；下架或刪除了就是 None。"""
        return product and next((p for p in self.brain.products if key_of(p) == key_of(product)), None)

    def say(self, text: str) -> None:
        text = str(text).strip()[:300]
        if not text:
            raise ValueError("請輸入要說的話")
        with self.wake:
            if not self.running or self.mode == "assist":
                raise ValueError("要先開始帶貨或自動內容模式，AI 才會出聲")
            self.answers.appendleft({"id": self._id(), "text": text, "source": "manual", "question": None})
            self.wake.notify_all()
            self._changed()

    def set_caption(self, text: str) -> None:
        with self.lock:
            self.caption = str(text).strip()[-80:]
            self._changed()

    def show(self, comment_id: Optional[int]) -> None:
        with self.lock:
            self.shown = next((c for c in self.chat if c["id"] == comment_id), None)
            self._changed()

    # ---- 留言 ----

    def comment(self, author: str, text: str, platform: str = "manual") -> Optional[dict[str, Any]]:
        author = re.sub(r"\s+", " ", str(author)).strip()[:30] or "觀眾"
        text = re.sub(r"\s+", " ", str(text)).strip()[:200]
        if not text or self.brain.is_blocked(author + " " + text):
            return None
        with self.lock:
            now = time.monotonic()
            self.recent = {k: t for k, t in self.recent.items() if now - t < REPEAT_SECONDS}
            key = f"c:{author}:{text}"
            if key in self.recent:
                return None
            self.recent[key] = now
            item = {
                "id": self._id(), "author": author, "text": text, "platform": platform,
                "question": is_question(text), "suggestion": "", "status": "",
            }
            self.chat.append(item)
            if self.running and item["question"]:
                self._ask(item, forced=False)
            self._changed()
            return item

    def answer(self, comment_id: int) -> None:
        """控制台手動要求回答某一則留言。"""
        with self.lock:
            item = next((c for c in self.chat if c["id"] == comment_id), None)
            if not item:
                raise ValueError("這則留言已經不在清單裡了")
            if not self.running:
                raise ValueError("請先開始直播模式")
            self._ask(item, forced=True)
            self._changed()

    def _ask(self, item: dict[str, Any], forced: bool) -> None:
        # 資料裡有的答案立刻回，不必排在比較慢的 AI 後面
        reply = self.brain.rule_reply(item["text"], self.product)
        if reply:
            item["status"] = self._route(item, reply, forced)
            self.wake.notify_all()
        elif not self.brain.llm.enabled:
            item["status"] = "沒有答案，請真人回覆"
        else:
            try:
                self.questions.put_nowait((self.epoch, item, forced))
                item["status"] = "思考中"
            except queue.Full:
                item["status"] = "太多留言，略過"

    def _think_loop(self) -> None:
        while not self.closing:
            try:
                epoch, item, forced = self.questions.get(timeout=0.5)
            except queue.Empty:
                continue
            with self.lock:
                if epoch != self.epoch:
                    item["status"] = ""
                    continue
                product, context = self.product, self.context
            reply, status = None, "沒有答案，請真人回覆"
            try:
                reply = self.brain.llm_reply(item["text"], product, context)
            except Exception as e:
                status = f"AI 連不上（{type(e).__name__}），請真人回覆"
            with self.wake:
                if epoch != self.epoch:
                    item["status"] = ""
                    continue
                item["status"] = self._route(item, reply, forced) if reply else status
                self.wake.notify_all()
                self._changed()

    def _route(self, item: dict[str, Any], reply: Reply, forced: bool) -> str:
        if self.brain.is_blocked(reply.text):
            return "回答含禁用詞，已攔下"
        item["suggestion"] = reply.text
        if self.mode == "assist":
            return "建議回答"
        question = {"id": item["id"], "author": item["author"], "text": item["text"]}
        entry = {"id": self._id(), "text": reply.text, "source": reply.source, "question": question,
                 "product": reply.product}
        if reply.source == "llm" and self.approve and not forced:
            self.pending.append({**entry, "at": time.monotonic()})
            del self.pending[:-20]
            return "等你審核"
        # 很多人問同一題時只回答一次
        key = f"a:{reply.text}"
        if key in self.recent and not forced:
            return "剛剛回答過了"
        self.recent[key] = time.monotonic()
        if len(self.answers) >= 10:
            return "排隊太長，略過"
        self.answers.append(entry)
        return "排隊回答"

    def review(self, pending_id: int, approve: bool, text: Optional[str] = None) -> None:
        with self.wake:
            entry = next((p for p in self.pending if p["id"] == pending_id), None)
            if not entry:
                raise ValueError("這則回答已經過期或處理過了")
            self.pending.remove(entry)
            self._mark(entry, "排隊回答" if approve else "你選擇不回答")
            if approve:
                entry.pop("at")
                entry["text"] = (text or entry["text"]).strip()[:300]
                self.answers.append(entry)
                self.wake.notify_all()
            self._changed()

    # ---- YouTube ----

    def connect_youtube(self, url: str, key: str) -> None:
        video_id = parse_video_id(url)
        if not key:
            name = self.cfg.get("youtube", {}).get("api_key_env", "YOUTUBE_API_KEY")
            raise ValueError(f"還沒設定 YouTube 金鑰，請先設定環境變數 {name} 再重新啟動")
        self.disconnect_youtube()
        with self.lock:
            client = YouTubeChat(
                video_id, key, float(self.cfg.get("planned_hours", 3)),
                lambda author, text: self.comment(author, text, "youtube"),
                lambda status: self._youtube_status(client, status),
            )
            self.youtube = client
            client.start()

    def _youtube_status(self, client: YouTubeChat, status: str) -> None:
        with self.lock:
            if client is self.youtube and status != self.youtube_status:
                self.youtube_status = status
                self._changed()

    def disconnect_youtube(self) -> None:
        with self.lock:
            if self.youtube:
                self.youtube.stop()
                self.youtube = None
            self.youtube_status = "未連接"
            self._changed()

    # ---- 說話 ----

    def _script(self, mode: str) -> Generator[tuple[str, Optional[dict[str, Any]]], Optional[bool], None]:
        """無限輪播的講稿。每一輪重新讀檔，直播中改內容下一輪就生效。"""
        yield self.brain.opening(video=bool(self.host.idle)), None
        while True:
            if mode == "sell":
                for product in list(self.brain.products):
                    i = 0
                    # 每段都重新拿資料：介紹到一半改價、下架或賣完，下一段就會反映
                    while (product := self._fresh(product)) and product.get("stock") != 0:
                        parts = self._parts(product)
                        if i >= len(parts):
                            break
                        again = yield parts[i], product
                        i += not again
            else:
                self._refresh_feeds()
                for title in self.headlines:
                    yield title, None
                for path in sorted((self.data_dir / "content").glob("*.txt")):
                    for part in split_text(path.read_text("utf-8")):
                        yield part, None
            yield "", None  # 一輪結束；內容全空時也不會卡死

    def _parts(self, product: dict[str, Any]) -> list[str]:
        show = product.get("show")
        first = [show["text"]] if show and self.host.show(show["text"], product) else []
        return first + self.brain.pitch(product)

    def _refresh_feeds(self) -> None:
        if time.monotonic() - self.feeds_at < FEED_SECONDS:
            return
        self.feeds_at = time.monotonic()
        lines: list[str] = []
        for feed in self.cfg.get("feeds", []):
            try:
                titles = [t for t in read_feed(feed["url"]) if not self.brain.is_blocked(t)]
                lines += [f"{feed['name']}報導，{t}。" for t in titles]
            except Exception as e:
                self.error = f"讀不到新聞來源 {feed.get('name', '')}（{type(e).__name__}）"
        self.headlines = lines

    def _new_script(self, mode: str) -> None:
        with self.script_lock:
            self.script, self.upcoming = self._script(mode), None

    def _peek(self) -> tuple[str, Optional[dict[str, Any]]]:
        """下一段要說的。先準備好之後資料又改了，就請講稿重寫同一段。"""
        version = self.brain.version
        if self.upcoming is None:
            self.upcoming = next(self.script)
        elif self.upcoming[1] and version != self.upcoming_version:
            self.upcoming = self.script.send(True)
        self.upcoming_version = version
        return self.upcoming

    def _next_segment(self) -> tuple[str, Optional[dict[str, Any]]]:
        with self.script_lock:
            segment, self.upcoming = self._peek(), None
            return segment

    def _prepare_loop(self) -> None:
        """趁主播說話時先合成接下來要說的，段落之間才不會冷場。"""
        tried = ""
        while not self.closing:
            time.sleep(0.1)
            if not self.current:
                continue
            try:
                with self.script_lock:
                    ahead, product = self._peek()
                    texts = [] if self.host.show(ahead, product) else [ahead]
                with self.lock:
                    texts = [a["text"] for a in list(self.answers)[:2]] + texts
                text = next((t for t in texts if t and t not in self.audio and not self.host.clip(t)), "")
                if text and text != tried:
                    tried = text
                    self._synth(text)
            except Exception as e:
                self.error = f"準備下一段時出錯（{type(e).__name__}: {e}）"

    def _speak_loop(self) -> None:
        epoch, in_a_row, empty = -1, 0, 0
        while not self.closing:
            with self.wake:
                if not self.running or self.mode == "assist":
                    self.wake.wait(1)
                    continue
                if epoch != self.epoch:
                    epoch, in_a_row, empty = self.epoch, 0, 0
                    self._new_script(self.mode)
                for old in [p for p in self.pending if time.monotonic() - p["at"] >= PENDING_SECONDS]:
                    self.pending.remove(old)
                    self._mark(old, "審核逾時，沒有回答")
                entry = None
                if self.answers and in_a_row < MAX_ANSWERS_IN_A_ROW:
                    entry = self.answers.popleft()
                    in_a_row += 1
            try:
                if entry is None:
                    in_a_row = 0
                    text, product = self._next_segment()
                    if not text:
                        empty += 1
                        if empty > 1:
                            self._wait(epoch, 5)
                        continue
                    entry = {"id": 0, "text": text, "source": "script", "question": None}
                    with self.lock:
                        if epoch == self.epoch:
                            self.product, self.context = product, text
                empty = 0
                self._speak(epoch, entry)
            except Exception as e:  # 無人值守：記下錯誤、休息一下、換一份新的講稿繼續
                with self.lock:
                    self.error = f"播出時出錯，已自動重試（{type(e).__name__}: {e}）"
                    self._changed()
                self._new_script(self.mode)
                self._wait(epoch, 5)

    def _synth(self, text: str) -> tuple[Optional[bytes], float]:
        with self.synth_lock:
            if text in self.audio:
                self.audio.move_to_end(text)
                return self.audio[text]
            try:
                result = self.voice.synth(text)
            except Exception as e:
                self.error = f"語音合成失敗，這一段只有字幕（{type(e).__name__}: {e}）"
                return SilentVoice().synth(text)
            self.audio[text] = result
            while len(self.audio) > 32:
                self.audio.popitem(last=False)
            return result

    def _speak(self, epoch: int, entry: dict[str, Any]) -> None:
        show = self.host.show(entry["text"], self.product) if entry["source"] == "script" else None
        video = show or self.host.clip(entry["text"])
        data, seconds = (None, video[1]) if video else self._synth(entry["text"])
        with self.wake:
            if epoch != self.epoch:
                return
            clip = self._id()
            if data:
                self.clips[clip] = data
                while len(self.clips) > 4:
                    self.clips.popitem(last=False)
            self.skipping = False
            self._mark(entry, "已回答")
            self.current = {
                **entry, "id": clip, "audio": f"/audio/{clip}.wav" if data else None,
                "video": f"/host/{video[0]}" if video else None,
                "show": bool(show),
                "seconds": round(seconds, 2), "started": time.monotonic(),
            }
            self._changed()
        self._wait(epoch, seconds)
        with self.lock:
            if epoch != self.epoch:
                return
            self.current = None
            self._changed()
        self._wait(epoch, self.gap)

    def _wait(self, epoch: int, seconds: float) -> None:
        end = time.monotonic() + seconds
        with self.wake:
            while epoch == self.epoch and not self.skipping and (left := end - time.monotonic()) > 0:
                self.wake.wait(left)
            self.skipping = False
