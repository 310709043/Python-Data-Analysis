"""下載開源中文語音模型（約 160 MB，MIT 授權）到 ai_live/models/。"""

from __future__ import annotations

import hashlib
import shutil
import sys
import tarfile
import urllib.request
from pathlib import Path

from voice import MODEL_DIR

URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-melo-tts-zh_en.tar.bz2"
SHA256 = "826530766943389dad1512371db97997f51676922039268178105d79b5db8217"


def main() -> int:
    if (MODEL_DIR / "model.onnx").exists():
        print(f"已經有語音模型了：{MODEL_DIR}")
        return 0
    MODEL_DIR.parent.mkdir(parents=True, exist_ok=True)
    archive = MODEL_DIR.parent / "download.tar.bz2"
    staging = MODEL_DIR.parent / "unpacking"
    print("下載語音模型中，約 160 MB…")
    try:
        digest = hashlib.sha256()
        with urllib.request.urlopen(URL, timeout=60) as res, archive.open("wb") as out:
            while chunk := res.read(1 << 20):
                digest.update(chunk)
                out.write(chunk)
        if digest.hexdigest() != SHA256:
            print("檔案校驗不符，可能下載不完整或內容被更動。請再試一次。", file=sys.stderr)
            return 1
        shutil.rmtree(staging, ignore_errors=True)
        with tarfile.open(archive) as tar:
            tar.extractall(staging, filter="data")
        # 全部解開才搬到正式位置，中途中斷不會留下半套模型
        shutil.rmtree(MODEL_DIR, ignore_errors=True)
        (staging / MODEL_DIR.name).rename(MODEL_DIR)
    finally:
        archive.unlink(missing_ok=True)
        shutil.rmtree(staging, ignore_errors=True)
    print(f"完成：{MODEL_DIR}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
