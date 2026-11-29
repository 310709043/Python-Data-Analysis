# 第七次葬禮：劇情動畫（Remotion）

用 [Remotion](https://www.remotion.dev/)（用 React 寫影片）做的劇情動畫。分鏡見 [`../story/06-cutscenes.md`](../story/06-cutscenes.md)。

| 影片 | 長度 | 狀態 |
|---|---|---|
| 開場「頭七」 | 55 秒 | ✅ `src/Opening.jsx` |
| 表結局「第七根釘」＋倒帶「第八次葬禮」 | 64 秒 | ✅ `src/Endings.jsx` 的 `SurfaceEnding` |
| 真結局「換你喊她」 | 68 秒 | ✅ `src/Endings.jsx` 的 `TrueEnding` |

## 畫面怎麼來的

- **遠景**：網頁原型的 3D 場景截圖（`public/*.jpg`），在 Remotion 裡加推鏡、霧、飄紙錢、燭光閃爍、膠片顆粒、電影黑邊。重新截圖用 `tools/capture-shots.js`。
- **角色特寫**：Pixelwright 輸出的像素動畫（`public/mother.png`、`taoist-priest.png` 和 JSON），放大 15 倍照原本的每格時間播放。
- **敲釘、棺材裡的眼睛**：直接在程式裡畫 160×90 的像素畫面，放大 12 倍。
- **字型**：思源宋體（Noto Serif TC），只含影片用到的字（`public/fonts/`）。要加新字幕時，記得重新下載包含新字的子集。
- **倒帶**：表結局最後把整段畫面用 Remotion 的 `<Freeze>` 倒著快轉，聲音也是把前面的音軌倒過來加速。
- **聲音**：`audio/opening_audio.py`（開場）和 `audio/endings_audio.py`（兩個結局，共用 `audio/sfx.py`）用程式合成，包括嗩吶、木魚、帝鐘、敲釘、心跳、喊魂、哭喪調、水聲和鑼。之後可以換成真的錄音或作曲。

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

輸出在 `out/`：`opening.mp4`、`surface-ending.mp4`、`true-ending.mp4`。想邊改邊看，用 `npm run studio`，會在瀏覽器開一個可以拖時間軸的預覽。

## 授權提醒

Remotion 個人和 3 人以下的公司可以免費使用；公司規模更大時需要買授權。上架 Steam 前，請到 Remotion 官網確認當時的授權條款。
