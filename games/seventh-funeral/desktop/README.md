# 第七次葬禮：桌面版（Steam 用）

把 `prototype/seventh-funeral.html` 包成 Windows 程式（Mac 也能包，自己測試用）。完全離線：three.js、字型、影片都放在程式資料夾裡，不連任何網站。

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

- `dist/SeventhFuneral-Setup-0.39.0.exe`：**安裝檔**。給別人下載的就是這一個（itch.io、自己的網站、傳給朋友）。雙擊後會先出現授權條款，可以選安裝位置，裝好會在桌面和開始選單放「第七次葬禮」的捷徑，控制台可以正常解除安裝。
- `dist/win-unpacked/`：同一份遊戲、沒包成安裝檔的資料夾，雙擊 `SeventhFuneral.exe` 開。**上傳 Steam 的是這個資料夾**（Steam 自己會幫玩家安裝，不用安裝檔）。

試玩版跑 `npm run dist:demo-win`，安裝檔是 `dist-demo/SeventhFuneralDemo-Setup-0.39.0.exe`。

> 安裝檔一定要在 **Windows** 上打包。在 Linux 上（`dist:win-on-linux`）做不出安裝檔，也沒辦法開「防竄改」。

### 沒有 Windows 電腦：讓 GitHub 幫你打包

repo 裡有一個自動打包設定（`.github/workflows/seventh-funeral-windows.yml`），會在 GitHub 的雲端 Windows 上跑 `dist:demo-win` 和 `dist:win`：

1. 只要改了遊戲檔或這個資料夾、push 上去，它就會自己開始打包（大約 10–15 分鐘）。
2. 到 GitHub 的 repo 頁 → 上面的 **Actions** → 點最新那一次「第七次葬禮 Windows 安裝檔」→ 拉到最下面 **Artifacts**，按名字下載（下載下來是 zip，解開就是檔案）：
   - `SeventhFuneralDemo-Setup`：試玩版安裝檔
   - `SeventhFuneralDemo-SteamFolder`：試玩版上傳 Steam 用的資料夾
   - `SeventhFuneral-Setup`、`SeventhFuneral-SteamFolder`：正式版（**repo 是私人的才會有**，公開時只做試玩版）
3. 檔案保留 14 天，過期了就再 push 一次或在 Actions 頁按「Re-run」。

私人 repo 用 GitHub Actions 有每月免費分鐘數（Windows 的分鐘數算比較多倍），一個月打包幾次用不完；實際額度以 GitHub 的 Settings → Billing 為準。這是正式的 Windows 打包，exe 有圖示，「防竄改」也有開。

### Mac 版（自己在 MacBook 上玩桌面版）

```bash
npm install
```

```bash
npm start
```

想要一個可以放進「應用程式」的 Mac 版：`npm run dist:mac`（試玩版：`npm run dist:demo-mac`），做好的 `.dmg` 在 `dist/`（試玩版在 `dist-demo/`）。這是你自己電腦做出來的，所以直接打開就行。

要給別人玩的 Mac 版還需要 Apple 開發者帳號簽名（每年 99 美元），不然對方的電腦會擋。Steam 上 Mac 玩家很少，先只上 Windows 就好。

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

## 防抄（v0.39）

先講實話：**任何電腦遊戲都不可能百分之百不被拆**，玩家的電腦上一定要有能跑的檔案。能做的是讓拆的人很麻煩、讓偷的人在法律上站不住腳。這個專案已經做了這些：

| 保護 | 做了什麼 | 擋得住誰 |
| --- | --- | --- |
| 程式縮寫 | `build-app.mjs` 打包時用 terser 把所有變數、函式名稱改成 `a`、`b`、`e` 這種短名字，拿掉註解和空白 | 想直接複製程式拿去改的人：看得到，但看不懂、很難改 |
| asar 封裝 | 遊戲檔（程式、字型、影片）全部包進一個 `app.asar`，安裝資料夾裡看不到散落的檔案 | 打開資料夾就想抓圖、抓影片的人 |
| 防竄改（Electron fuses） | 只能從 `app.asar` 載入；`app.asar` 被改過就拒絕開啟；關掉 Node 模式和除錯參數；正式版沒有開發者工具 | 改檔案作弊、改成別的遊戲再拿去散布的人 |
| 授權條款 | `build/eula.txt`（中英文），安裝時一定要按同意。寫明禁止複製、拆解、轉售、拿美術劇情去用；歡迎直播和影片 | 給你檢舉、下架、提告時的依據 |
| 著作權標示 | 標題畫面、製作群、exe 檔案資訊都寫「© 2026 大老鷹工作室」 | 同上 |

要測試時想看得懂的程式：`node build-app.mjs --readable`。

**你自己要做的（比上面全部都重要）：**

1. **把 GitHub repo 改成私人。** 現在 `310709043/Python-Data-Analysis` 是公開的：整個遊戲的原始碼、美術、影片、劇本，任何人都能直接下載。到 GitHub 的 repo 頁面 → Settings → 最下面 Danger Zone → Change repository visibility → Make private。
2. **完整版的網頁連結不要外流。** 完整版網頁裡就是整份遊戲。給朋友玩只傳試玩版連結或試玩版安裝檔。
3. **留著證據。** 台灣的著作權是作品完成就自動有，不用登記；但要能證明是你先做的。git 的提交紀錄（每一次修改都有日期）、PSD／原始美術檔、這份 repo 都留好，不要刪。
4. **上 Steam。** Steam 版要登入 Steam 帳號、有買才能玩，比自己放安裝檔難盜版得多。拿到 App ID 之後可以再加 Steam 的擁有權檢查（steamworks.js），沒買的人開不了。
5. **被抄了怎麼辦。** 在 Steam、itch.io、GitHub、YouTube 都有著作權檢舉（DMCA）表單，附上你的 git 紀錄和原始檔，通常幾天內就會下架。

## 還沒做的

- 圖示目前是遺照圓框加一個「七」（`build/icon.png`、`build/icon.ico`）。想換就直接換這兩個檔案。Steam 商店和收藏庫的圖要另外在 Steamworks 後台上傳。
- Steam 成就：要接 Steamworks SDK（例如 steamworks.js），之後再做。
- 程式碼簽章：不簽也能上 Steam，只是第一次開可能被 Windows SmartScreen 擋一下（安裝檔也一樣：玩家要按「其他資訊 → 仍要執行」）。之後有預算可以買憑證簽名。
- Steam 擁有權檢查（steamworks.js）：要等拿到 App ID。

## 授權

- three.js：MIT
- Noto Serif／Sans 的 TC、SC、JP、KR（繁中、简中、日文、韓文），IBM Plex Mono：SIL Open Font License 1.1。授權檔會被複製到 `app/fonts/`。
- Electron、Chromium：授權檔在打包好的資料夾裡（`LICENSE.electron.txt`、`LICENSES.chromium.html`）。
