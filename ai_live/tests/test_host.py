import json
import shutil

import pytest
from brain import Brain
from conftest import ROOT, until
from host import Host, line_id
from host_lines import build
from test_server import call


class Voice:
    name = "fake"

    def synth(self, text):
        return b"wav", 0.3


@pytest.fixture
def shop(tmp_path, cfg):
    shutil.copytree(ROOT / "data", tmp_path, dirs_exist_ok=True)
    build(cfg, tmp_path, Voice())
    for key in json.loads((tmp_path / "host" / "lines.json").read_text("utf-8")):
        (tmp_path / "host" / f"{key}.webm").write_bytes(b"0123456789")
    (tmp_path / "host" / "idle.webm").write_bytes(b"idle")
    return tmp_path


def test_every_scripted_line_has_a_clip(make, shop):
    d = make(shop)
    d.start("sell", ["youtube"])
    d.comment("小明", "馬克杯多少錢？")
    d.comment("小明", "馬克杯還有現貨嗎？")
    until(lambda: len(d.spoken) > 9, 10)
    without = [e["text"] for e in d.spoken if not d.host.clip(e["text"])]
    assert without and all("目前還有" in t for t in without)
    assert any("影像、聲音" in e["text"] for e in d.spoken)


def test_old_price_clip_is_never_used(cfg, shop):
    old = Brain(cfg, shop).rule_reply("馬克杯多少錢", None).text
    host = Host(shop / "host")
    assert host.clip(old)
    raw = (shop / "products.json").read_text("utf-8").replace('"price": 320', '"price": 280')
    (shop / "products.json").write_text(raw, "utf-8")
    new = Brain(cfg, shop).rule_reply("馬克杯多少錢", None).text
    assert "280" in new and host.clip(new) is None


def test_needs_idle_picture(shop):
    (shop / "host" / "idle.webm").unlink()
    host = Host(shop / "host")
    assert host.idle is None
    assert all(host.clip(line["text"]) is None for line in host.lines.values())
    (shop / "host" / "host.jpg").write_bytes(b"x")
    host.reload()
    assert host.idle == "host.jpg"


def test_lines_require_prices(cfg, shop):
    raw = (shop / "products.json").read_text("utf-8").replace('"price": 320', '"price": null')
    (shop / "products.json").write_text(raw, "utf-8")
    with pytest.raises(ValueError, match="價格"):
        build(cfg, shop, Voice())


def test_media_ranges(panel, shop):
    d, port = panel
    d.data_dir = shop
    name = line_id(next(iter(Host(shop / "host").lines.values()))["text"])
    assert call(port, "GET", f"/host/{name}.webm") == (200, b"0123456789")
    assert call(port, "GET", f"/host/{name}.webm", Range="bytes=4-") == (206, b"456789")
    assert call(port, "GET", f"/host/{name}.webm", Range="bytes=2-3") == (206, b"23")
    assert call(port, "GET", "/host/lines.json")[0] == 404
    assert call(port, "GET", "/host/../products.json")[0] == 404
