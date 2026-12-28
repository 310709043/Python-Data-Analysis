import http.client
import io
import json
import struct
import threading

import pytest
from brain import Brain
from conftest import until
from server import LiveServer
from shop import SAMPLE, Shop
from test_server import call


def item(code, name, price, **more):
    return {"code": code, "name": name, "price": price, "stock": None, "unit": "件", "aliases": [],
            "specs": {}, "selling_points": ["第一段。", "第二段。"], **more}


@pytest.fixture
def folder(tmp_path):
    data = {"trial": False, "keep": 1, "faq": [], "products": [
        item("03", "神秘款", 100, show={"video": "s.mp4", "text": "看", "seconds": 1}), item("04", "清新款", 200)]}
    (tmp_path / "products.json").write_text(json.dumps(data), "utf-8")
    return tmp_path


def box(kind, body=b""):
    return struct.pack(">I4s", len(body) + 8, kind) + body


MP4 = box(b"ftyp", b"isom0000") + box(b"mdat", b"hvc1") + box(b"moov", b"..avc1..")
HEVC_MOV = box(b"ftyp", b"qt  0000") + box(b"mdat", b"x" * 50) + box(b"moov", b"..hvc1..")


def test_save_keeps_other_fields_and_backs_up(folder):
    shop = Shop(folder)
    shop.save("03", {"price": 390, "specs": {"尺寸": " M、L "}, "selling_points": ["好看。", "", "好看。"]})
    raw = shop.read()
    p = raw["products"][0]
    assert (p["price"], p["specs"], p["selling_points"]) == (390, {"尺寸": "M、L"}, ["好看。"])
    assert p["show"]["video"] == "s.mp4" and raw["keep"] == 1
    assert json.loads((folder / "products.json.bak").read_text("utf-8"))["products"][0]["price"] == 100
    shop.save(None, {"code": "09", "name": "新款"})
    assert [x["key"] for x in shop.listing()["products"]] == ["03", "04", "09"]
    shop.move("09", -1)
    shop.move("03", -1)
    shop.delete("04")
    assert [x["key"] for x in shop.listing()["products"]] == ["03", "09"]


@pytest.mark.parametrize("key, fields", [
    ("03", {}), ("03", {"price": 0}), ("03", {"price": 9.5}), ("03", {"price": True}), ("03", {"price": "100"}),
    ("03", {"stock": -1}), ("03", {"name": " "}), ("03", {"name": "清新款"}), ("03", {"code": "05"}),
    ("03", {"original_price": 100}), ("03", {"image": "../x.png"}), ("03", {"show": {}}), ("03", {"specs": {"尺寸": ""}}),
    ("99", {"price": 1}), (None, {"name": "沒款號"}), (None, {"code": "04", "name": "重複"}), (None, {"code": "../a", "name": "壞"}),
])
def test_bad_edits_change_nothing(folder, key, fields):
    before = (folder / "products.json").read_bytes()
    with pytest.raises(ValueError):
        Shop(folder).save(key, fields)
    assert (folder / "products.json").read_bytes() == before


def test_sample_data_is_read_only():
    before = (SAMPLE / "products.json").read_bytes()
    shop = Shop(SAMPLE)
    assert not shop.listing()["editable"]
    for edit in (lambda: shop.set_trial(True), lambda: shop.upload("x", "image", io.BytesIO(b"x"), 1)):
        with pytest.raises(ValueError, match="範例"):
            edit()
    assert (SAMPLE / "products.json").read_bytes() == before


def test_trial_needs_prices(folder):
    shop = Shop(folder)
    shop.set_trial(True)
    shop.save("04", {"price": None})
    with pytest.raises(ValueError, match="清新款"):
        shop.set_trial(False)
    shop.save("04", {"hidden": True})
    shop.set_trial(False)
    assert shop.read()["trial"] is False


def test_uploads(folder):
    shop = Shop(folder)

    def up(kind, data, size=None):
        return shop.upload("03", kind, io.BytesIO(data), len(data) if size is None else size)

    assert up("video", MP4) == ""
    assert "HEVC" in up("video", HEVC_MOV)
    assert up("video", b"\x1aE\xdf\xa3 webm data") == ""
    assert shop.listing()["products"][0]["videos"] == ["03-1.mp4", "03-2.mov", "03-3.webm"]
    shop.delete_video("03", "03-2.mov")
    assert up("video", MP4) == "" and (folder / "videos" / "03-2.mp4").exists()
    up("image", b"\xff\xd8\xff photo bytes")
    image = shop.read()["products"][0]["image"]
    assert image.endswith(".jpg") and (folder / "images" / image).exists()
    for kind, data, size in [("video", b"<html>not a video", None), ("video", MP4[:-4], None), ("video", MP4, len(MP4) + 9),
                             ("image", b"<svg onload=x>", None), ("image", b"", None), ("other", b"x", None),
                             ("image", b"x", 99_999_999)]:
        with pytest.raises(ValueError):
            up(kind, data, size)
    with pytest.raises(ValueError):
        shop.delete_video("03", "../products.json")
    assert not [f for d in ("videos", "images") for f in (folder / d).iterdir() if f.name.startswith(".")]


def test_hidden_product_is_not_sold(cfg, folder):
    Shop(folder).save("04", {"hidden": True})
    brain = Brain(cfg, folder)
    assert [p["code"] for p in brain.products] == ["03"]
    reply = brain.rule_reply("清新款多少錢", brain.products[0])
    assert "沒有販售" in reply.text and "100" not in reply.text


def slow(d, seconds=0.25):
    d.voice.synth = lambda text: (b"RIFF", seconds)


def test_new_price_is_used_at_once_while_live(make, folder):
    d, shop = make(folder), Shop(folder)
    slow(d)
    d.start("sell", ["youtube"])
    until(lambda: d.current and d.current["text"] == "第二段。" and d.upcoming, 8)
    assert "100 元" in d.upcoming[0]  # 舊價格的台詞已經準備好了
    d.comment("小明", "神秘款多少錢？")
    assert "100 元" in d.answers[0]["text"]
    shop.save("03", {"price": 777}, live=True)
    d.reload()
    assert "777 元" in d.answers[0]["text"] and d.snapshot()["product"]["price"] == 777
    until(lambda: any("清新款" in e["text"] for e in d.spoken), 8)
    said = [e["text"] for e in d.spoken]
    assert not any("100 元" in t for t in said)
    assert sum("777 元" in t for t in said) == 2  # 留言回答一次、介紹一次


def test_hiding_the_current_product_moves_on(make, folder):
    d, shop = make(folder), Shop(folder)
    slow(d)
    d.start("sell", ["youtube"])
    until(lambda: d.current and "神秘款" in d.current["text"] and d.upcoming, 8)
    shop.save("03", {"hidden": True}, live=True)
    d.reload()
    count = len(d.spoken)
    assert d.snapshot()["product"] is None
    until(lambda: len(d.spoken) > count + 1, 8)
    assert "清新款" in d.spoken[count]["text"]


def test_live_product_must_keep_a_price(folder):
    with pytest.raises(ValueError, match="直播中"):
        Shop(folder).save("03", {"price": None}, live=True)


def test_ai_answers_with_numbers_are_dropped_after_an_edit(make, folder):
    d = make(folder)
    slow(d, 5)
    d.start("sell", ["youtube"])
    until(lambda: d.current)
    for text in ("現在只要 100 元喔", "這款很百搭"):
        d.answers.append({"id": d._id(), "text": text, "source": "llm", "question": {"id": 0, "author": "", "text": ""}, "product": None})
    d.reload()
    assert [e["text"] for e in d.answers] == ["這款很百搭"]


@pytest.fixture
def shop_panel(make, folder):
    d = make(folder)
    srv = LiveServer(0, d)
    threading.Thread(target=srv.serve_forever, args=(0.02,), daemon=True).start()
    yield d, srv.server_address[1]
    srv.shutdown()
    srv.server_close()


def test_edit_over_http(shop_panel):
    d, port = shop_panel
    for path in ("/products", "/products.js", "/common.js", "/panel.css"):
        assert call(port, "GET", path)[0] == 200, path
    assert call(port, "POST", "/api/products/save", {"key": "03", "fields": {"price": 555}})[0] == 200
    assert d.brain.products[0]["price"] == 555
    code, data = call(port, "POST", "/api/products/save", {"key": "03", "fields": {"price": -1}})
    assert code == 400 and "售價" in json.loads(data)["error"]
    assert call(port, "POST", "/api/faq", {"faq": [{"keywords": ["退貨"], "answer": "請私訊。"}]})[0] == 200
    assert d.brain.faq[0]["answer"] == "請私訊。"
    assert call(port, "POST", "/api/faq", {"faq": [{"keywords": [], "answer": "x"}]})[0] == 400

    def upload(body, **headers):
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
        conn.request("POST", "/api/upload?kind=video&key=03", body, {"Content-Type": "application/octet-stream", **headers})
        res = conn.getresponse()
        return res.status, json.loads(res.read())

    assert upload(MP4) == (200, {"ok": True, "warning": ""})
    assert upload(b"nonsense data here")[0] == 400
    assert upload(MP4, Origin="https://evil.example")[0] == 403
    assert upload(MP4, **{"Content-Type": "text/plain"})[0] == 403
    listing = json.loads(call(port, "GET", "/api/products")[1])
    assert listing["products"][0]["videos"] == ["03-1.mp4"]
