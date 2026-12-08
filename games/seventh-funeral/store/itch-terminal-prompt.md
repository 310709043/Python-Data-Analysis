# 給 terminal 版的指令：把試玩版放上 itch.io

整段複製貼給 terminal 版 Claude Code（在 MacBook 上、有瀏覽器操作工具的那個）。

```text
幫我把《第七次葬禮》試玩版放上 itch.io，讓 Windows、Mac、手機的人都能下載或直接玩。

規則：
- 帳號密碼、Email 驗證、付款和稅務設定都由我自己輸入，你不要碰。需要登入時停下來叫我。
- 頁面先設成 Restricted（只有我看得到）。要改成 Public 之前一定先問我。
- 不要改 Buy Me a Coffee 和 Google 表單。
- 我的 Email 不要出現在任何公開頁面。

步驟：
1. 在 repo 資料夾 git pull（分支 claude/focused-ride-hjujc4），讀 games/seventh-funeral/store/itch-page.md，後面全部照它做。
2. 下載三個檔案：GitHub repo 頁 → Actions → 最新一次成功的「第七次葬禮 安裝檔（Windows／Mac／網頁）」→ 最下面 Artifacts：
   SeventhFuneralDemo-Setup、SeventhFuneralDemo-Mac、SeventhFuneralDemo-Web。
   （有裝 gh 而且登入過的話，也可以用 gh run download。）
   Setup 和 Mac 的 zip 要解開，拿裡面的 .exe 和 .dmg；Web 的 zip 不要解開，直接上傳。
3. 打開 https://itch.io/game/new （我沒有帳號的話，先停下來讓我自己註冊和登入）。
4. 照 itch-page.md 的表格填：標題、網址、簡介、Kind of project 選 HTML、Pricing 選 No payments、Embed 960×540 + Mobile friendly（Landscape）+ Fullscreen button、Genre、Tags、介紹文字、Comments 開、Visibility 選 Restricted。
   AI generation disclosure 那一欄先問我怎麼填。
5. 上傳三個檔案：Web zip 勾「This file will be played in the browser」，.exe 勾 Windows，.dmg 勾 macOS。
6. 封面上傳 games/seventh-funeral/art/steam/itch/cover.png；截圖從 games/seventh-funeral/art/steam/screenshots/ 上傳 09、05、02、08、07 五張。
7. 存檔後打開頁面自己測：
   a. 按 Run game，網頁版能進到標題畫面、按一下能開始。
   b. 下載 dmg、裝到「應用程式」、照介紹裡的步驟打開一次，記下 macOS 實際顯示的按鈕文字（如果跟介紹寫的不一樣，告訴我）。
8. 回報給我：itch.io 頁面網址、哪些步驟成功、哪裡卡住（附截圖或錯誤訊息）。

做完之後我會回到另一個對話，請那邊幫我把 Threads 貼文和試玩版連結改成這個 itch.io 網址。
```
