# itch.io 下載頁（試玩版）

Threads、BMC、之後的 Steam 頁，都只貼這一個連結：`https://<你的帳號>.itch.io/the-seventh-funeral`。
一個頁面裡有三種玩法：

| 給誰 | 檔案 | 從哪裡拿 |
|---|---|---|
| Windows 電腦 | `SeventhFuneralDemo-Setup-0.39.0.exe`（安裝檔） | GitHub → Actions → 最新一次「第七次葬禮 安裝檔」→ Artifacts → `SeventhFuneralDemo-Setup` |
| Mac（Apple 晶片和 Intel 都可以） | `SeventhFuneralDemo-0.39.0-Mac.dmg` | 同上 → `SeventhFuneralDemo-Mac` |
| 不想安裝、用手機 | 網頁版 zip | 同上 → `SeventhFuneralDemo-Web`（下載下來的 zip 直接上傳，不用解開） |

GitHub 的 Artifacts 下載下來都會再包一層 zip：**安裝檔和 dmg 要先解開，上傳裡面的 .exe / .dmg**；網頁版那個 zip 直接上傳。

封面圖：`art/steam/itch/cover.png`（630×500）。截圖：`art/steam/screenshots/` 挑 5 張（建議 09、05、02、08、07，都是頭七、二七能看到的東西就更好）。

## 建立頁面時怎麼選

| 欄位 | 填什麼 |
|---|---|
| Title | 第七次葬禮 The Seventh Funeral（試玩版） |
| Project URL | `the-seventh-funeral` |
| Short description | 死人要辦七次葬禮，才不會回來。台灣民俗恐怖動作 Roguelite。 |
| Classification | Games |
| Kind of project | **HTML**（這樣網頁版可以直接在頁面上玩，安裝檔一樣可以下載） |
| Release status | In development |
| Pricing | **No payments**（贊助走 Buy Me a Coffee，連結寫在介紹裡，帳目才不會分兩邊） |
| Uploads | 三個檔案，見下面 |
| Embed options | 960 × 540、勾 **Mobile friendly**（Orientation 選 Landscape）、勾 **Fullscreen button** |
| Genre | Action |
| Tags | horror, roguelite, folk-horror, taiwan, pixel-art, atmospheric, singleplayer, psychological-horror, short, gamepad |
| AI generation disclosure | 照實填（遊戲裡有用 AI 協助的部分就勾，itch 會問） |
| App store links / Community | Comments 打開 |
| Visibility | 先選 **Restricted**（只有你看得到）→ 自己測過再改 **Public** |

上傳的三個檔案，每個上傳完要標記：

- 網頁版 zip：勾 **This file will be played in the browser**
- `.exe`：平台勾 **Windows**
- `.dmg`：平台勾 **macOS**

## 介紹文字（貼到 Description）

```
村裡的規矩：死人要辦七次葬禮，才不會回來。

你是陳阿生。你躺在靈堂的棺材裡，蓋子是開的。村子已經替你辦了第一次葬禮，你卻醒了。
拿起哭喪棒，走過出殯的路，守住每一區的禁忌。有人喊你的名字時，不要回應。

每死一次，你會回到靈堂，從頭再走一次。

台灣民俗恐怖動作 Roguelite。試玩版可以玩頭七・送葬路、二七・紙紮鋪。

▍怎麼玩
・網頁版：按上面的「Run game」直接玩（手機也可以，橫放）
・Windows：下載 Setup.exe，雙擊安裝
・Mac：下載 .dmg，把遊戲拖進「應用程式」

▍第一次打開被擋住？
這款遊戲是一個人做的，還沒有買微軟和 Apple 的開發者簽名，所以第一次打開會被系統提醒，這是正常的。
・Windows：出現「Windows 已保護您的電腦」→ 按「其他資訊」→「仍要執行」
・Mac：先打開一次（會被擋）→ 到「系統設定 → 隱私權與安全性」→ 拉到最下面按「仍要打開」→ 輸入密碼
  如果顯示「已損毀」，打開「終端機」貼上這行再開一次：
  xattr -dr com.apple.quarantine /Applications/SeventhFuneralDemo.app

▍操作
鍵盤滑鼠、手把、觸控都可以。

▍玩完之後
結尾會有兩個按鈕：一個是贊助它上架 Steam，一個是填試玩回饋。你的回饋我每一則都會看。
贊助：https://buymeacoffee.com/lowbatterytown

大老鷹工作室

──────────

The village rule: the dead need seven funerals, or they come back. You are A-sheng, and you keep waking up in your open coffin. Take up the mourning staff, walk the funeral roads and keep each one's taboo. When someone calls your name, don't answer.

A Taiwanese folk horror action roguelite. This demo covers the first two funerals. Play in the browser, or download for Windows / Mac.

First launch blocked? I'm a solo developer without paid code signing yet.
・Windows: "Windows protected your PC" → More info → Run anyway
・Mac: open it once → System Settings → Privacy & Security → Open Anyway
  If it says the app is damaged, run in Terminal: xattr -dr com.apple.quarantine /Applications/SeventhFuneralDemo.app

Keyboard & mouse, gamepad, and touch are all supported. Languages: 繁中 / 简中 / English / 日本語 / 한국어.
```

## 上線前自己測一次

1. 頁面還是 Restricted 時，用另一個瀏覽器（或無痕視窗）打開頁面網址，網頁版按 Run game 玩到第一個房間。
2. 在 Mac 上下載 dmg、裝起來、照上面的步驟打開一次。
3. 結尾畫面按「填寫試玩回饋」，確認會開新分頁（itch.io 的網頁版是包在框框裡的，要確認按鈕在框框裡也能開）。
4. 都沒問題 → Visibility 改 **Public** → 把連結貼到 Threads。
5. Windows 安裝檔找朋友試一次（或之後有人回報問題再修）。

itch.io 後台的 Analytics 看得到：多少人看了頁面、多少人按了 Run game、多少人下載。發 Threads 隔天看一次，記到 `第七次葬禮_試玩回饋與贊助.xlsx`。
