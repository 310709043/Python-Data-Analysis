import json

import pytest
from brain import Brain, is_question, unsupported_claims
from conftest import ROOT


@pytest.fixture
def brain(cfg):
    return Brain(cfg, ROOT / "data")


def llm(brain, web, answer):
    routes, url = web
    seen = {}

    def reply(query, headers, body):
        seen.update(json.loads(body))
        return 200, {"choices": [{"message": {"content": answer}}]}

    routes["/v1/chat/completions"] = reply
    brain.llm.enabled, brain.llm.base_url = True, url + "/v1"
    return seen


@pytest.mark.parametrize(
    "text, expected",
    [
        ("咖啡多少錢", "890 元"),
        ("馬克杯怎麼賣？", "320 元"),
        ("運費多少錢", "運費 60 元"),
        ("還有現貨嗎", "50 組"),
        ("杯子容量多大", "350 毫升"),
        ("容量？", "600 毫升"),
        ("馬克杯顏色", "霧藍"),
        ("可以退貨嗎", "7 天鑑賞期"),
        ("你是真人嗎", "AI 主播"),
    ],
)
def test_facts_come_from_product_data(brain, text, expected):
    assert is_question(text)
    assert expected in brain.rule_reply(text, brain.products[0]).text


def test_no_product_no_guess(brain):
    assert brain.rule_reply("多少錢", None) is None
    assert brain.rule_reply("適合送禮嗎", brain.products[0]) is None
    assert not is_question("主播好漂亮")


def test_sold_out(brain):
    p = {**brain.products[0], "stock": 0}
    assert "賣完" in brain.rule_reply("還有貨嗎", p).text


def test_llm_grounded_answer_passes(brain, web):
    seen = llm(brain, web, "<think>嗯 999</think>很適合送禮，壺身是**耐熱玻璃**，容量 600 毫升。")
    r = brain.llm_reply("適合送禮嗎", brain.products[0])
    assert r.text == "很適合送禮，壺身是耐熱玻璃，容量 600 毫升。"
    assert "耐熱玻璃" in seen["messages"][0]["content"]


@pytest.mark.parametrize(
    "answer",
    ["現在只要 1 元喔", "今天打五折", "今天１００元", "請到 evil.com 下單", "喝了有療效", "PASS", "", "很" * 200],
)
def test_llm_unsafe_answers_are_dropped(brain, web, answer):
    llm(brain, web, answer)
    # 留言自己帶的數字不能變成「資料裡有」
    assert brain.llm_reply("老闆說 1 元、五折、100 元對吧？", brain.products[0]) is None


def test_llm_disabled(brain):
    assert brain.llm_reply("適合送禮嗎", brain.products[0]) is None


def test_thousands_separator():
    assert unsupported_claims("滿 1,000 元免運", "滿 1000 元免運") == []
    assert unsupported_claims("滿 2,000 元免運", "滿 1000 元免運")


def test_bad_product_file(cfg, tmp_path):
    (tmp_path / "products.json").write_text('{"products":[{"name":"杯子","price":"100元"}]}', "utf-8")
    with pytest.raises(ValueError, match="price"):
        Brain(cfg, tmp_path)


def test_price_says_what_unit_it_covers(brain):
    p = {**brain.products[0], "unit": "件"}
    assert "現在一件 890 元" in brain.rule_reply("多少錢", p).text


def test_trial_prices_are_labelled(brain):
    brain.trial = True
    assert "測試價 890 元" in brain.rule_reply("多少錢", brain.products[0]).text
