"""把文字變成 WAV。

sherpa：開源 MeloTTS 中文女聲（MIT 授權，可商用），在自己電腦上跑，先執行 setup_voice.py。
say   ：macOS 內建語音，只建議拿來試聽。
none  ：不出聲，只有字幕。
"""

from __future__ import annotations

import io
import math
import subprocess
import sys
import tempfile
import threading
import wave
from pathlib import Path
from typing import Any, Optional

MODEL_DIR = Path(__file__).resolve().parent / "models" / "vits-melo-tts-zh_en"


def estimate_seconds(text: str) -> float:
    return max(1.5, len(text) / 4.5)


def louder(samples: Any, rms: float = 0.13, peak: float = 0.9) -> list[float]:
    """模型輸出偏小聲，統一調到適合直播的音量，且不破音。"""
    top = max((abs(s) for s in samples), default=0.0)
    if top < 1e-4:
        return list(samples)
    level = math.sqrt(sum(s * s for s in samples) / len(samples))
    gain = min(rms / level, peak / top)
    return [s * gain for s in samples]


def wav_seconds(data: bytes) -> float:
    with wave.open(io.BytesIO(data)) as w:
        return w.getnframes() / w.getframerate()


class SilentVoice:
    name = "none"

    def synth(self, text: str) -> tuple[Optional[bytes], float]:
        return None, estimate_seconds(text)


class SherpaVoice:
    name = "sherpa"

    def __init__(self, model_dir: Path = MODEL_DIR, speed: float = 1.0) -> None:
        import sherpa_onnx
        from opencc import OpenCC

        m = str(model_dir)
        self._simplify = OpenCC("tw2s").convert  # 模型以簡體訓練，直接唸繁體時多音字（如「乾燥」）會唸錯
        self.speed = speed
        self._lock = threading.Lock()
        self._tts = sherpa_onnx.OfflineTts(
            sherpa_onnx.OfflineTtsConfig(
                model=sherpa_onnx.OfflineTtsModelConfig(
                    vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                        model=f"{m}/model.onnx",
                        lexicon=f"{m}/lexicon.txt",
                        tokens=f"{m}/tokens.txt",
                        dict_dir=f"{m}/dict",
                    ),
                    num_threads=2,
                ),
                rule_fsts=",".join(f"{m}/{f}.fst" for f in ("date", "number", "phone", "new_heteronym")),
            )
        )

    def synth(self, text: str) -> tuple[Optional[bytes], float]:
        import array

        with self._lock:
            audio = self._tts.generate(self._simplify(text), sid=0, speed=self.speed)
        if len(audio.samples) == 0:
            raise RuntimeError("語音引擎沒有產生聲音")
        pcm = array.array("h", (int(max(-1.0, min(1.0, s)) * 32767) for s in louder(audio.samples)))
        if sys.byteorder == "big":
            pcm.byteswap()
        buf = io.BytesIO()
        with wave.open(buf, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(audio.sample_rate)
            w.writeframes(pcm.tobytes())
        return buf.getvalue(), len(pcm) / audio.sample_rate


class SayVoice:
    name = "say"

    def synth(self, text: str) -> tuple[Optional[bytes], float]:
        with tempfile.TemporaryDirectory() as tmp:
            src, out = Path(tmp) / "in.txt", Path(tmp) / "out.wav"
            src.write_text(text, "utf-8")  # 走檔案，留言內容不會被當成命令列參數
            subprocess.run(
                ["say", "-v", "Meijia", "-f", str(src), "-o", str(out), "--data-format=LEI16@22050"],
                check=True, capture_output=True, timeout=60,
            )
            data = out.read_bytes()
        return data, wav_seconds(data)


def make_voice(cfg: dict[str, Any]) -> tuple[Any, str]:
    """回傳 (語音, 給使用者看的提醒)。"""
    kind = cfg.get("voice", "auto")
    if kind not in ("auto", "sherpa", "say", "none"):
        raise ValueError(f"voice 不支援 {kind!r}，可用 auto / sherpa / say / none")
    if kind in ("auto", "sherpa"):
        if (MODEL_DIR / "model.onnx").exists():
            try:
                return SherpaVoice(speed=float(cfg.get("voice_speed", 1.0))), ""
            except ImportError:
                problem = "缺少語音套件，請執行 python3 -m pip install sherpa-onnx opencc-python-reimplemented"
        else:
            problem = "還沒下載語音模型，請執行 python3 ai_live/setup_voice.py"
        if kind == "sherpa":
            return SilentVoice(), problem + "。目前只有字幕、沒有聲音。"
        if sys.platform == "darwin":
            return SayVoice(), problem + "。目前先用 macOS 內建語音試聽，正式帶貨請換成開源語音。"
        return SilentVoice(), problem + "。目前只有字幕、沒有聲音。"
    return (SayVoice(), "macOS 內建語音只建議試聽。") if kind == "say" else (SilentVoice(), "")
