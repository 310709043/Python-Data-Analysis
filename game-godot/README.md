# ECHO 回聲（Godot 4 版）

在黑暗中，聲音是你唯一的眼睛。這是網頁版 `game-demo/echo-3d.html` 移植到 **Godot 4.3** 的版本，內容完全相同：5 章 26 關、7 種敵人、6 種結局、深淵模式，並且可以匯出成 Windows / macOS / Linux 執行檔上架 Steam。

## 怎麼開啟

1. 下載 **Godot 4.3 以上**（標準版即可，不需要 .NET 版）：https://godotengine.org/download
2. 打開 Godot → 「匯入」→ 選這個資料夾裡的 `project.godot`
3. 按右上角的 ▶（或 F5）開始遊戲

第一次開啟時，Godot 會花幾秒匯入音效檔。

## 和網頁版相比，改進了什麼

| 項目 | 網頁版 | Godot 版 |
|---|---|---|
| 3D 音效 | 手動計算左右聲道 | 引擎原生 3D 音效（聆聽者跟著角色），方向與距離更自然 |
| 殘響、壓縮 | 自己寫的 | 引擎內建音效匯流排：SFX / Music / Amb 各自有殘響，總輸出有壓縮器 |
| 尋路 | JavaScript 廣度優先搜尋 | 引擎原生 `AStarGrid2D` |
| 關卡網格 | 每面牆都畫 | 相鄰牆之間看不見的面不畫，整個關卡只用幾次繪製呼叫 |
| 手把 | 不支援 | 支援 Xbox / PlayStation 手把 |
| 存檔 | 瀏覽器 localStorage | 存在玩家電腦（`user://echo_save.json`） |
| 發行 | 只能在瀏覽器玩 | 可以匯出執行檔上 Steam |
| 配樂 | 瀏覽器即時合成 | 預先算好的音檔（`tools/render_audio.py`），用 `pitch_scale` 移調 |

## 操作

| 動作 | 鍵盤 | 手把 |
|---|---|---|
| 移動 | WASD / 方向鍵 | 左搖桿 |
| 回聲 | Space | A / ✕ |
| 潛行 | Shift | LB / L1 |
| 丟石頭 | E | X / □ |
| 尖嘯 | Q | Y / △ |
| 確認 | Enter | Start |
| 回主選單 | Esc | Back / Select |
| 重來 / 音樂開關 | R / M | — |

按鍵設定在 `scripts/data.gd` 的 `_setup_input()`。

## 資料夾結構

```
game-godot/
├── project.godot          專案設定
├── scenes/main.tscn       主場景（只掛一個腳本，其他都用程式建立）
├── scripts/
│   ├── game.gd            遊戲本體：狀態、玩家、守衛 AI、恐懼、尖嘯、抉擇、結局、深淵
│   ├── world.gd           關卡網格與聲波系統
│   ├── ui.gd              所有介面
│   ├── mapgen.gd          深淵模式的地圖生成
│   ├── audio.gd           音效、3D 音效、配樂（全域）
│   ├── data.gd            讀取遊戲資料、按鍵設定（全域）
│   └── save.gd            存檔（全域）
├── shaders/               聲波顯影、牆面、塵埃、恐怖濾鏡
├── data/game_data.json    所有地圖、故事、抉擇、結局、數值
├── audio/                 40 個音效與配樂（.ogg）
├── fonts/                 上架前放中文字型（見 fonts/README.md）
├── tests/test_runner.gd   自動測試與截圖
└── tools/                 從網頁版匯出資料、產生音檔的腳本
```

## 想修改內容

- **故事、抉擇、結局、關卡數值、守衛數值**：改 `data/game_data.json`，不用動程式。
- **地圖**：`levels` 裡每關的 `map` 是字串陣列，符號：`#` 牆、`.` 地板、`~` 碎玻璃、`P` 起點、`C` 音核、`E` 出口、`F` 殘響、`G` 巡守者、`L` 盲聽者、`T` 哨兵、`S` 幽影、`H` 空殼、`W` 蟲群、`M` 擬聲者。
- **音效**：改 `tools/render_audio.py` 的參數後重新執行（需要 Python、numpy、ffmpeg）：
  ```bash
  python3 tools/render_audio.py
  ```

## 自動測試

不用開編輯器，在命令列執行（42 項：26 關通關、抉擇、6 種結局、每種敵人、尖嘯、恐懼、深淵、難度）：

```bash
godot --headless --fixed-fps 60 --path . -- --run-tests
```

在沒有螢幕的環境執行時，Godot 會印出很多 `Parameter "m" is null`，那是無畫面模式的假渲染器造成的，不影響結果。截圖模式（需要畫面）：

```bash
godot --path . -- --shots
```

截圖存在 `tests/shots/`。

## 匯出與上架 Steam

1. Godot 選單「編輯器 → 管理匯出範本」→ 下載（約 1 GB，只需要一次）。
2. 「專案 → 匯出」，已經預設好 **Windows Desktop** 和 **Linux**，按「匯出專案」。
   - 已經設定把 `data/*.json` 打包進去（`include_filter`），並排除 `tests/`、`tools/`。
3. **上架前必做**：
   - 在 `fonts/` 放入開源中文字型（建議 Noto Sans TC），否則沒裝中文字型的電腦會顯示方塊。
   - 換掉 Godot 預設圖示：「專案設定 → 應用程式 → 設定 → 圖示」，以及匯出設定裡的 Windows 圖示。
   - Steam 成就、雲端存檔：安裝 **GodotSteam** 外掛（https://godotsteam.com）。
   - Steam 商店的成熟內容問卷：故事有暗示傷害兒童的恐怖情節，需要如實申報。

## 尚未驗證

- 這個版本的邏輯和畫面，是在雲端環境用軟體渲染測試的。**還沒有在真正的顯示卡、喇叭和手把上試過**，第一次在你的電腦上玩時，請特別注意音量平衡、泛光強度和手把手感。
- 尚未實際匯出過執行檔（匯出範本需要在你的電腦上下載）。
