# 第七次葬禮：桌面版（Steam 用）

把 `prototype/seventh-funeral.html` 包成 Windows 程式。完全離線：three.js、字型、影片都放在程式資料夾裡，不連任何網站。

## 需要的東西

- Node.js 20 以上（https://nodejs.org ，裝 LTS 版）
- 在 Windows 上打包最省事，exe 會有自己的圖示（`build/icon.ico`）。在 Linux 上要用 `npm run dist:win-on-linux`，做出來的 exe 沒有圖示。

## 三個指令

在這個資料夾（`games/seventh-funeral/desktop`）打開命令提示字元：

```bash
npm install
```

```bash
npm start
```

`npm start` 會直接開遊戲來玩，確認沒問題再打包：

```bash
npm run dist:win
```

做好的東西在 `dist/`：

- `dist/win-unpacked/`：整個資料夾就是遊戲，雙擊 `SeventhFuneral.exe` 開。**上傳 Steam 的就是這個資料夾。**
- `dist/SeventhFuneral-0.36.0-win.zip`：同一份東西壓成 zip，給朋友試玩用。

每次改了 `prototype/seventh-funeral.html`，重新跑 `npm run dist:win` 就好，它會自己重新產生 `app/`。

開發時想看錯誤訊息：`npm run dev`（會開開發者工具）。

## 試玩版（Steam Demo）

同一份遊戲檔，打包時加一個開關，就變成只有頭七、二七的試玩版：

```bash
npm run dist:demo-win
```

做好的東西在 `dist-demo/win-unpacked/`（程式叫 `SeventhFuneralDemo.exe`）。先試玩：`npm run start:demo`。

試玩版和正式版不一樣的地方：

- 只能玩頭七、二七。章節選擇裡三七以後會顯示「正式版」。
- 二七打完會出現結尾畫面：說明正式版還有哪五次葬禮，有「加入願望清單」和「回到靈堂，繼續守」兩個按鈕。按回到靈堂可以繼續刷二七。
- 標題畫面多一個「試玩版」字樣。
- 只帶開場影片，所以比正式版小（遊戲檔約 70 MB，正式版約 105 MB）。
- 存檔在 `%APPDATA%\SeventhFuneralDemo\saves`。**正式版第一次開、還沒有存檔時，會自動把試玩版的存檔搬過來**（香火、供桌、圖鑑、遺物、設定）。

「加入願望清單」按鈕要知道正式版在 Steam 的 App ID 才會出現。開好 Steamworks 之後，打包時這樣給：

```bash
npm run dist:demo-win -- --appid=你的AppID
```

沒給就不會顯示這個按鈕，其他都照常。按下去會用 Steam 打開商店頁；沒有 Steam 的話改用瀏覽器開。

網頁版要測試試玩版：網址後面加 `?demo`。

### 在 Steamworks 上架試玩版

1. 正式版的 App 頁面 → **All Associated Packages, DLC, Demos and Tools** → 建立 Demo。Steam 會給試玩版一個自己的 App ID。
2. 試玩版也要建 Depot，照下面「上傳 Steam」的步驟，上傳 `dist-demo/win-unpacked/`，執行檔填 `SeventhFuneralDemo.exe`。
3. Steam Cloud（可以不開）：Root 一樣用 `WinAppDataRoaming`，Subdirectory 改成 `SeventhFuneralDemo/saves`。
4. 試玩版不用另外做商店頁，會掛在正式版的商店頁上（「下載試玩版」按鈕）。
5. 想參加 Steam 新品節（Next Fest），試玩版要在報名截止前上線。新品節一年三次，報名時間看 Steamworks 後台的公告。

## 遊戲裡多了什麼（v0.35）

- 一開就是全螢幕。F11 或 Alt+Enter 切換，設定裡也有開關。
- 手把（Xbox 配置；Steam 會幫 PlayStation、Switch 手把轉換）：
  - 左搖桿／十字鍵：移動
  - A：攻擊、確定
  - B：衝刺、返回
  - X：互動
  - Y：定身符
  - LB／LT：哭喪
  - RB／RT：衝刺
  - BACK：重抽祭品
  - START：暫停
  - 選單可以用十字鍵和 A、B 操作。
- 設定裡的「按鍵設定」可以改鍵盤按鍵。
- 音量分成主音量、音樂、音效。
- 切出遊戲（Alt+Tab、打開 Steam 介面）會自動暫停。
- 標題選單多了「離開遊戲」。

## 存檔與錯誤紀錄（Steam Cloud 要設的路徑）

| 東西 | 位置 |
|---|---|
| 存檔 | `%APPDATA%\SeventhFuneral\saves\*.json` |
| 錯誤紀錄 | `%APPDATA%\SeventhFuneral\logs\game.log` |

玩家回報問題時，請他把 `game.log` 傳給你。

Steamworks 後台 → **Steam Cloud** → 開啟 Auto-Cloud，設定一條 Root Path：

- Root：`WinAppDataRoaming`
- Subdirectory：`SeventhFuneral/saves`
- Pattern：`*.json`
- OS：Windows

這樣不用接 Steam SDK，存檔就會跟著帳號走。

## 上傳 Steam（SteamPipe）

1. Steamworks 後台建一個 Depot（Windows），記下 App ID、Depot ID。
2. 下載 Steamworks SDK，用裡面的 `tools/ContentBuilder`。
3. 把 `dist/win-unpacked/` 裡的所有檔案放進 `ContentBuilder/content/`。
4. 後台 **Installation → General**：
   - Launch Option 的 Executable：`SeventhFuneral.exe`
   - OS：Windows
5. 用 `steamcmd` 上傳（照 SDK 裡 `app_build_<AppID>.vdf` 的範例改 ID）。
6. 在後台把 build 設成 default branch 之前，先用 beta branch 自己下載來玩一次。

## Steam 介面（Shift+Tab）

Electron 遊戲的 Steam 介面有時候會不出現。`main.js` 已經加了常見的兩個修正（`in-process-gpu`、`disable-direct-composition`）。實際上傳後，從 Steam 開遊戲按 Shift+Tab 確認。如果還是不出現，不影響遊戲本身，只是看不到好友和截圖鍵。

## 還沒做的

- 圖示目前是遺照圓框加一個「七」（`build/icon.png`、`build/icon.ico`）。想換就直接換這兩個檔案。Steam 商店和收藏庫的圖要另外在 Steamworks 後台上傳。
- Steam 成就：要接 Steamworks SDK（例如 steamworks.js），之後再做。
- 程式碼簽章：不簽也能上 Steam，只是第一次開可能被 Windows SmartScreen 擋一下。

## 授權

- three.js：MIT
- Noto Serif／Sans 的 TC、SC、JP、KR（繁中、简中、日文、韓文），IBM Plex Mono：SIL Open Font License 1.1。授權檔會被複製到 `app/fonts/`。
- Electron、Chromium：授權檔在打包好的資料夾裡（`LICENSE.electron.txt`、`LICENSES.chromium.html`）。
