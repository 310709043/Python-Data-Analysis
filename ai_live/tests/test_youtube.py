from datetime import datetime, timezone

import pytest
from conftest import until
from youtube_chat import DAILY_UNITS, YouTubeChat, parse_video_id, poll_interval


def test_parse_video_id():
    for url in ("https://www.youtube.com/watch?v=abcdefghijk&t=1", "https://youtu.be/abcdefghijk",
                "https://youtube.com/live/abcdefghijk?si=x", "https://studio.youtube.com/video/abcdefghijk/livestreaming",
                " abcdefghijk "):
        assert parse_video_id(url) == "abcdefghijk"
    with pytest.raises(ValueError):
        parse_video_id("https://www.youtube.com/@someone")


@pytest.mark.parametrize("hours", [1, 3, 24])
def test_quota_lasts_whole_stream(hours):
    assert hours * 3600 / poll_interval(hours) * 5 <= DAILY_UNITS + 1e-6


def item(text, when):
    return {"snippet": {"displayMessage": text, "publishedAt": when}, "authorDetails": {"displayName": "小明"}}


def client(url):
    got, status = [], []
    c = YouTubeChat("abcdefghijk", "KEY", 3, lambda a, t: got.append((a, t)), status.append, url)
    c.interval = 0.02
    return c, got, status


def test_reads_new_messages_and_pages(web):
    routes, url = web
    seen = []
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.123456Z")

    def messages(query, headers, body):
        seen.append((query, headers["X-Goog-Api-Key"]))
        if "pageToken=T2" in query:
            return 403, {"error": {"errors": [{"reason": "liveChatEnded"}]}}
        return 200, {"nextPageToken": "T2", "items": [item("舊留言", "2020-01-01T00:00:00Z"), item("多少錢", now)]}

    routes["/videos"] = lambda *a: (200, {"items": [{"liveStreamingDetails": {"activeLiveChatId": "C"}}]})
    routes["/liveChat/messages"] = messages
    c, got, status = client(url)
    c.start()
    until(lambda: not c.is_alive())
    assert got == [("小明", "多少錢")]
    assert status[-1] == "已停止：直播已結束"
    assert all(key == "KEY" and "KEY" not in q for q, key in seen)


def test_not_live(web):
    routes, url = web
    routes["/videos"] = lambda *a: (200, {"items": []})
    c, _, status = client(url)
    c.start()
    until(lambda: not c.is_alive())
    assert "找不到進行中的聊天室" in status[-1]


def test_server_error_retries(web):
    routes, url = web
    routes["/videos"] = lambda *a: (503, {})
    c, _, status = client(url)
    c.start()
    until(lambda: any("重試" in s for s in status))
    assert c.is_alive()
    c.stop()
