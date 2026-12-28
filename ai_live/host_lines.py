"""列出帶貨會用到的固定台詞，並產生語音，拿去做數位人說話影片。

    python3 ai_live/host_lines.py

會寫到 my_shop/host/：lines.json 和 audio/<編號>.wav。
把每個 wav 配上主播照片做成影片，存成 host/<編號>.mp4（或 .webm）就會自動使用。
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from brain import Brain
from host import Host, line_id
from server import ROOT, load_config
from voice import make_voice


def build(cfg: dict, data: Path, voice) -> dict[str, dict]:
    folder = data / "host"
    (folder / "audio").mkdir(parents=True, exist_ok=True)
    lines: dict[str, dict] = {}
    for text in Brain(cfg, data).fixed_lines():
        key = line_id(text)
        audio, seconds = voice.synth(text)
        if not audio:
            raise SystemExit("要先安裝語音才能產生台詞，請看 README 的「第一次使用」")
        (folder / "audio" / f"{key}.wav").write_bytes(audio)
        lines[key] = {"text": text, "seconds": round(seconds, 2)}
    (folder / "lines.json").write_text(json.dumps(lines, ensure_ascii=False, indent=2), "utf-8")
    return lines


def main() -> None:
    shop = ROOT / "my_shop"
    parser = argparse.ArgumentParser(description="產生數位人要說的台詞")
    parser.add_argument("--data", type=Path, default=shop)
    args = parser.parse_args()
    cfg = load_config(args.data / "config.json")
    voice, notice = make_voice(cfg)
    if notice:
        print(notice)
    lines = build(cfg, args.data, voice)
    host = Host(args.data / "host")
    done = sum(1 for line in lines.values() if host.clip(line["text"]))
    minutes = sum(line["seconds"] for line in lines.values()) / 60
    print(f"共 {len(lines)} 句、{minutes:.1f} 分鐘，其中 {done} 句已有影片。")
    if not host.idle:
        print("還沒有待機畫面，請把 idle.mp4 或 host.jpg 放進 host 資料夾。")


if __name__ == "__main__":
    main()
