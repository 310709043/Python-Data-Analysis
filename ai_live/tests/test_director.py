import time

import pytest
from conftest import until
from brain import Reply
from director import read_feed, split_text


def texts(d):
    return [e["text"] for e in d.spoken]


def test_sell_opens_with_ai_disclosure_and_loops(make):
    d = make()
    d.start("sell", ["youtube"])
    until(lambda: len(d.spoken) > 14)
    assert "我是 AI 主播" in texts(d)[0]
    assert sum("接下來介紹手沖咖啡組" in t for t in texts(d)) >= 2
    assert any("馬克杯" in t for t in texts(d))


def test_tiktok_never_gets_ai_voice(make):
    d = make()
    for mode in ("sell", "auto"):
        with pytest.raises(ValueError, match="TikTok"):
            d.start(mode, ["youtube", "tiktok"])
    assert not d.running
    d.start("assist", ["tiktok"])
    d.comment("小明", "咖啡多少錢？", "tiktok")
    assert "890" in d.chat[-1]["suggestion"]
    with pytest.raises(ValueError):
        d.say("測試")
    time.sleep(0.3)
    assert d.spoken == []


def test_answer_is_spoken_once_for_same_question(make):
    d = make()
    d.start("sell", ["youtube"])
    for i in range(5):
        d.comment(f"觀眾{i}", "馬克杯多少錢？")
    until(lambda: any(e["source"] == "product" for e in d.spoken))
    time.sleep(0.3)
    answer, = [e for e in d.spoken if e["source"] == "product"]
    assert "馬克杯" in answer["product"]["name"]
    assert d.chat[0]["status"] == "已回答"
    assert "回答過" in d.chat[1]["status"]


def test_answers_do_not_starve_the_script(make):
    d = make()
    d.start("sell", ["youtube"])
    with d.lock:
        for i in range(9):
            d.answers.append({"id": i, "text": f"答{i}", "source": "faq", "question": None})
    until(lambda: sum(e["source"] == "faq" for e in d.spoken) == 9)
    run = longest = 0
    for e in d.spoken:
        run = run + 1 if e["source"] == "faq" else 0
        longest = max(longest, run)
    assert longest == 3


def test_blocked_and_repeated_comments(make):
    d = make()
    assert d.comment("詐騙", "加賴領錢") is None
    assert d.comment("加賴abc", "你好") is None
    assert d.comment("小明", "你好")
    assert d.comment("小明", "你好") is None


def test_ai_answers_wait_for_approval(make):
    d = make()
    d.brain.llm.enabled = True
    d.brain.llm_reply = lambda *a: Reply("很適合送禮。", "llm")
    d.start("sell", ["youtube"])
    d.comment("小明", "適合送禮嗎？")
    entry = until(lambda: d.pending and d.pending[0])
    time.sleep(0.2)
    assert not any(e["source"] == "llm" for e in d.spoken)
    d.review(entry["id"], True, "改過的回答")
    until(lambda: "改過的回答" in texts(d))
    until(lambda: d.chat[0]["status"] == "已回答")
    with pytest.raises(ValueError):
        d.review(entry["id"], True)


def test_ai_outage_is_reported_and_stream_continues(make):
    d = make()
    d.brain.llm.enabled, d.brain.llm.base_url = True, "http://127.0.0.1:9"
    d.start("sell", ["youtube"])
    item = d.comment("小明", "適合送禮嗎？")
    until(lambda: "連不上" in item["status"])
    n = len(d.spoken)
    until(lambda: len(d.spoken) > n + 2)


def test_voice_failure_falls_back_to_captions(make):
    d = make()

    def broken(text):
        raise RuntimeError("壞了")

    d.voice.synth = broken
    d.start("sell", ["youtube"])
    cur = until(lambda: d.snapshot()["current"])
    assert cur["audio"] is None and cur["text"]
    assert "只有字幕" in d.error


def test_skip_and_stop(make):
    d = make()
    d.voice.synth = lambda text: (None, 60)
    d.start("sell", ["youtube"])
    first = until(lambda: d.current)["id"]
    d.skip()
    until(lambda: d.current and d.current["id"] != first)
    d.stop()
    time.sleep(0.1)
    assert d.snapshot()["current"] is None


def test_auto_reads_files_feed_and_survives_bad_feed(make, tmp_path, web):
    routes, url = web
    routes["/rss"] = lambda *a: (200, (
        "<rss><channel><title>頻道</title><item><title>今天&amp;明天放晴</title></item>"
        "<item><title>保證獲利的標題</title></item></channel></rss>").encode())
    routes["/bad"] = lambda *a: (200, b"<rss")
    (tmp_path / "products.json").write_text("{}", "utf-8")
    (tmp_path / "content").mkdir()
    (tmp_path / "content" / "a.txt").write_text("第一段。\n\n第二段。", "utf-8")
    d = make(tmp_path, feeds=[{"name": "測試報", "url": url + "/rss"}, {"name": "壞報", "url": url + "/bad"}])
    d.start("auto", ["youtube"])
    until(lambda: texts(d).count("第二段。") >= 2)
    assert "測試報報導，今天&明天放晴。" in texts(d)
    assert not any("保證獲利" in t for t in texts(d))
    assert "壞報" in d.error


def test_empty_content_does_not_spin(make, tmp_path):
    (tmp_path / "products.json").write_text("{}", "utf-8")
    d = make(tmp_path)
    d.start("auto", ["youtube"])
    time.sleep(0.4)
    assert len(d.spoken) == 1
    with pytest.raises(ValueError, match="商品"):
        d.start("sell", ["youtube"])


def test_split_text():
    assert split_text("一句。兩句！\n\n新段") == ["一句。兩句！", "新段"]
    parts = split_text("這是十個字的一個句子。" * 30)
    assert len(parts) > 1 and all(len(p) <= 110 for p in parts)


def test_feed_rejects_local_files():
    with pytest.raises(ValueError):
        read_feed("file:///etc/passwd")


def test_missing_price_blocks_selling(make):
    d = make()
    d.brain.products[1]["price"] = None
    assert d.brain.rule_reply("馬克杯多少錢", None) is None
    with pytest.raises(ValueError, match="陶瓷馬克杯"):
        d.start("sell", ["youtube"])
    d.start("assist", ["youtube"])


def test_next_line_is_ready_before_current_ends(make):
    d = make()

    def slow(text):
        time.sleep(0.2)
        return b"x", 0.6

    d.voice.synth = slow
    d.start("sell", ["youtube"])
    until(lambda: d.current)
    d.comment("小明", "馬克杯多少錢？")
    starts = []
    end = time.monotonic() + 3
    while time.monotonic() < end:
        cur = d.current
        if cur and cur["started"] not in starts:
            starts.append(cur["started"])
        time.sleep(0.01)
    gaps = [b - a - 0.6 for a, b in zip(starts, starts[1:])]
    assert len(gaps) >= 3 and max(gaps) < 0.1


def test_product_videos_follow_the_code(tmp_path):
    from director import product_videos
    codes = {"03", "3", "03-9", ""}
    assert product_videos(tmp_path / "none", {"code": "03"}, codes) == []
    for name in ("03-10.mp4", "03-2.mp4", "03-1.MP4", "3.webm", "030.mp4", "03-9.mp4", "03.txt", "03 (1).mp4"):
        (tmp_path / name).write_bytes(b"v")
    assert product_videos(tmp_path, {"code": "03"}, codes) == ["03-1.MP4", "03-2.mp4", "03-10.mp4"]
    assert product_videos(tmp_path, {"code": "3"}, codes) == ["3.webm"]
    assert product_videos(tmp_path, {"code": "03-9"}, codes) == ["03-9.mp4"]
    assert product_videos(tmp_path, {"name": "沒款號"}, codes) == []
    assert product_videos(tmp_path, None, codes) == []
