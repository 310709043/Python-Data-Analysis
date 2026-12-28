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


def add_show(shop, **show):
    raw = json.loads((shop / "products.json").read_text("utf-8"))
    raw["products"][0]["show"] = {"video": "show-1.mp4", "text": "我拿起來給你們看。", "seconds": 0.3, **show}
    (shop / "products.json").write_text(json.dumps(raw), "utf-8")


def test_show_plays_before_the_pitch(make, shop):
    add_show(shop)
    (shop / "host" / "show-1.mp4").write_bytes(b"v")
    d = make(shop)
    d.start("sell", ["youtube"])
    until(lambda: d.current and d.current["show"], 5)
    snap = d.snapshot()
    assert snap["current"]["video"] == "/host/show-1.mp4" and snap["current"]["audio"] is None
    assert snap["product"]["name"] == d.brain.products[0]["name"]
    until(lambda: d.current and "接下來介紹" in d.current["text"], 5)
    assert not d.snapshot()["current"]["show"]


def test_missing_show_is_skipped(make, shop):
    add_show(shop)
    d = make(shop)
    d.start("sell", ["youtube"])
    until(lambda: len(d.spoken) > 3, 5)
    assert all("拿起來" not in e["text"] for e in d.spoken)


@pytest.mark.parametrize("bad", [{"video": "../x.mp4"}, {"video": "a.exe"}, {"text": ""}, {"seconds": 0}, {"seconds": "12"}])
def test_bad_show_is_rejected(cfg, shop, bad):
    add_show(shop, **bad)
    with pytest.raises(ValueError, match="show"):
        Brain(cfg, shop)


def test_quiet_voice_is_raised_without_clipping():
    from voice import louder
    out = louder([0.02, -0.02, 0.02, -0.02])
    assert max(map(abs, out)) == pytest.approx(0.13)
    assert max(map(abs, louder([0.01] * 99 + [0.5]))) == pytest.approx(0.9)
    assert louder([0.0, 0.0]) == [0.0, 0.0]
