import json
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from director import Director  # noqa: E402
from server import LiveServer, load_config  # noqa: E402


class FastVoice:
    """每段 0.05 秒，記錄說過的話。"""

    name = "fake"

    def __init__(self):
        self.said = []

    def synth(self, text):
        return b"RIFFfake", 0.05


def until(check, timeout=5):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        if value := check():
            return value
        time.sleep(0.01)
    raise AssertionError("等不到預期的結果")


@pytest.fixture
def cfg(tmp_path):
    c = load_config(tmp_path / "none.json")
    c["gap_seconds"] = 0
    return c


@pytest.fixture
def make(cfg):
    made = []

    def build(data=ROOT / "data", **changes):
        cfg.update(changes)
        d = Director(cfg, data, FastVoice())
        d.spoken = []
        original = d._speak
        d._speak = lambda epoch, entry: (d.spoken.append(entry), original(epoch, entry))[1]
        made.append(d)
        return d

    yield build
    for d in made:
        d.close()


@pytest.fixture
def web():
    """可以自訂回應的假網站：routes[path] = 函式(查詢字串, 標頭, 內容) -> (狀態碼, 資料)。"""
    routes, servers = {}, []

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _go(self):
            path, _, query = self.path.partition("?")
            body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
            code, data = routes[path](query, self.headers, body)
            data = data if isinstance(data, bytes) else json.dumps(data).encode()
            self.send_response(code)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        do_GET = do_POST = _go

    srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=srv.serve_forever, args=(0.02,), daemon=True).start()
    yield routes, f"http://127.0.0.1:{srv.server_address[1]}"
    srv.shutdown()
    srv.server_close()


@pytest.fixture
def panel(make):
    d = make()
    srv = LiveServer(0, d)
    threading.Thread(target=srv.serve_forever, args=(0.02,), daemon=True).start()
    yield d, srv.server_address[1]
    srv.shutdown()
    srv.server_close()
