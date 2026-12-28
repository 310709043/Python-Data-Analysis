import http.client
import json

import pytest
from conftest import until


def call(port, method, path, body=None, **headers):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    headers = {"Content-Type": "application/json", **{k.replace("_", "-"): v for k, v in headers.items()}}
    conn.request(method, path, json.dumps(body) if body is not None else None, headers)
    res = conn.getresponse()
    data = res.read()
    conn.close()
    return res.status, data


def test_pages_and_flow(panel):
    d, port = panel
    for path in ("/", "/overlay", "/panel.js", "/overlay.js", "/api/state", "/api/script"):
        assert call(port, "GET", path)[0] == 200, path
    assert call(port, "POST", "/api/start", {"mode": "sell", "platforms": ["youtube"]})[0] == 200
    cur = until(lambda: json.loads(call(port, "GET", "/api/state")[1])["current"])
    assert call(port, "GET", cur["audio"])[0] == 200
    assert call(port, "POST", "/api/stop", {})[0] == 200
    assert not d.running


def test_tiktok_error_reaches_panel(panel):
    code, data = call(panel[1], "POST", "/api/start", {"mode": "sell", "platforms": ["tiktok"]})
    assert code == 400 and "TikTok" in json.loads(data)["error"]


@pytest.mark.parametrize("headers", [
    {"Origin": "https://evil.example"}, {"Host": "evil.example"}, {"Content_Type": "text/plain"},
])
def test_other_sites_cannot_control(panel, headers):
    d, port = panel
    assert call(port, "POST", "/api/start", {"mode": "sell", "platforms": []}, **headers)[0] == 403
    assert not d.running


@pytest.mark.parametrize("path", ["/config.json", "/../server.py", "/static/panel.html", "/audio/1.wav", "/audio/x"])
def test_no_file_serving(panel, path):
    assert call(panel[1], "GET", path)[0] == 404


@pytest.mark.parametrize("path, body", [
    ("/api/start", {}), ("/api/start", {"mode": "x", "platforms": []}), ("/api/start", {"mode": "sell", "platforms": 3}),
    ("/api/start", []), ("/api/say", {"text": "hi"}), ("/api/answer", {"id": 999}),
    ("/api/youtube", {"url": "abcdefghijk"}), ("/api/chat", {}),
])
def test_bad_requests(panel, path, body):
    assert call(panel[1], "POST", path, body)[0] == 400


def test_product_images(panel, tmp_path):
    d, port = panel
    (tmp_path / "images").mkdir()
    (tmp_path / "images" / "a-1.webp").write_bytes(b"img")
    (tmp_path / "secret.png").write_bytes(b"no")
    d.data_dir = tmp_path
    assert call(port, "GET", "/images/a-1.webp") == (200, b"img")
    for path in ("/images/../secret.png", "/images/%2e%2e/secret.png", "/images/none.png", "/images/a.txt"):
        assert call(port, "GET", path)[0] == 404
    assert call(port, "GET", "/api/script") == (200, b'{"text": ""}')


def test_product_videos(panel, tmp_path):
    d, port = panel
    d.data_dir = tmp_path
    (tmp_path / "videos").mkdir()
    (tmp_path / "videos" / "A1.MOV").write_bytes(bytes(range(100)))
    (tmp_path / "videos" / "note.txt").write_text("x")
    assert call(port, "GET", "/videos/A1.MOV") == (200, bytes(range(100)))
    assert call(port, "GET", "/videos/A1.MOV", Range="bytes=10-19") == (206, bytes(range(10, 20)))
    assert call(port, "GET", "/videos/A1.MOV", Range="bytes=90-") == (206, bytes(range(90, 100)))
    for path in ("/videos/../products.json", "/videos/%2e%2e/a.mp4", "/videos/none.mp4", "/videos/note.txt", "/videos/"):
        assert call(port, "GET", path)[0] == 404, path
