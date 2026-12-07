# 第七次葬禮：劇情動畫（Remotion）

用 [Remotion](https://www.remotion.dev/)（用 React 寫影片）做的劇情動畫。分鏡見 [`../story/06-cutscenes.md`](../story/06-cutscenes.md)。

| 影片 | 長度 | 狀態 |
|---|---|---|
| 開場「頭七」 | 55 秒 | ✅ `src/Opening.jsx` |
| 表結局「第七根釘」＋倒帶「第八次葬禮」 | 64 秒 | ✅ `src/Endings.jsx` 的 `SurfaceEnding` |
| 真結局「換你喊她」 | 68 秒 | ✅ `src/Endings.jsx` 的 `TrueEnding` |
| 壞結局「留下來」 | 42 秒 | ✅ `src/Story.jsx` 的 `StayEnding` |
| 壞結局「應了」 | 42 秒 | ✅ `src/Story.jsx` 的 `AnswerEnding` |
| 神秘關卡「判」 | 28 秒 | ✅ `src/Story.jsx` 的 `YanluoFilm` |
| 章節開場：二七～尾七 | 各 15 秒 | ✅ `src/Story.jsx` 的 `Chapter1`～`Chapter6` |

## 畫面怎麼來的

- **遠景**：網頁原型的 3D 場景截圖（`public/*.jpg`），在 Remotion 裡加推鏡、霧、飄紙錢、燭光閃爍、膠片顆粒、電影黑邊。重新截圖用 `tools/capture-shots.js`。
- **角色特寫**：Pixelwright 輸出的像素動畫（`public/mother.png`、`taoist-priest.png` 和 JSON），放大 15 倍照原本的每格時間播放。
- **敲釘、棺材裡的眼睛**：直接在程式裡畫 160×90 的像素畫面，放大 12 倍。
- **字型**：思源宋體（Noto Serif TC），只含影片用到的字（`public/fonts/`）。要加新字幕時，記得重新下載包含新字的子集。
- **倒帶**：表結局最後把整段畫面用 Remotion 的 `<Freeze>` 倒著快轉，聲音也是把前面的音軌倒過來加速。
- **章節開場的空景**：遊戲裡各章 Boss 房的截圖（`public/ch<章>_bwide.jpg`、`ch<章>_blow.jpg`），二七用一般房間（`ch1_wide.jpg`、`ch1_low.jpg`）。
- **聲音**：`audio/opening_audio.py`（開場）、`audio/endings_audio.py`（表結局、真結局）、`audio/story_audio.py`（壞結局、判、章節開場），共用 `audio/sfx.py`，用程式合成，包括嗩吶、木魚、帝鐘、敲釘、心跳、喊魂、哭喪調、水聲和鑼。之後可以換成真的錄音或作曲。

### 防爆音

所有音軌輸出前都會經過 `sfx.master()`：

- 每段聲音頭尾各淡入淡出 3 毫秒，不會因為突然開始或切斷而「啪」一聲。
- 先壓縮（大聲的地方壓下來），再用「大聲段落的平均音量」對齊每支影片，最後用預看限幅把峰值固定在 -6 dBFS。
- 留 6 dB 給 AAC／Opus 編碼，解碼後也不會超過 0 dB 破音。

## 怎麼輸出

```bash
npm install
```

```bash
pip install numpy scipy
```

```bash
npm run audio
```

```bash
npm run render
```

輸出在 `out/`：`opening.mp4`、`surface-ending.mp4`、`true-ending.mp4`。

### 遊戲用的版本（全部影片 × 全部語言）

```bash
npm run game-videos
```

會把每支影片的五種語言都算一次，轉成 1280×720 的 mp4 和 webm，放到 `../prototype/video/`。全部重算要好幾個小時；只算一部分時用 `LANGS="zh-TW en" FILMS="StayEnding:bad-stay" bash tools/render-game-videos.sh`。

### 其他語言的字幕版

字幕和標題字卡是燒在畫面上的，所以每種語言各輸出一支。翻譯在 `src/i18n.js`，字型子集用 `node tools/fetch-fonts.mjs` 下載（改了字幕要重新跑）。輸出時加上 `--props`：

```bash
npx remotion render src/index.js Opening out/opening-full.en.mp4 --codec=h264 --crf=22 --scale=0.75 --props='{"lang":"en"}'
```

`lang` 可以是 `zh-CN`、`en`、`ja`、`ko`。遊戲用的版本再轉成 1280×720 的 mp4 和 webm，放在 `../prototype/video/<名字>.<語言>.mp4`（例如 `opening.en.mp4`），切到那個語言時遊戲會自動播對應的版本。想邊改邊看，用 `npm run studio`，會在瀏覽器開一個可以拖時間軸的預覽。

## 授權提醒

Remotion 個人和 3 人以下的公司可以免費使用；公司規模更大時需要買授權。上架 Steam 前，請到 Remotion 官網確認當時的授權條款。
