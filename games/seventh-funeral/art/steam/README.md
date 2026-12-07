# Steam 商店素材

上架 Steam 時要上傳的圖片和預告片都在這裡。所有素材都用遊戲裡的實際畫面和美術做成，沒有用生成圖。

> 尺寸是 2026 年 12 月查到的 Steamworks 規格。這個環境連不上 Steamworks 官方網站，上傳前請在 Steamworks 後台再核對一次，後台會直接告訴你尺寸對不對。

## Logo：三個方向（請選一個）

| 方向 | 檔案 | 感覺 |
|---|---|---|
| A 訃聞體 | `logo/logo-A-obituary.png` | 老式鉛字印刷、上下兩條訃聞框線、朱砂印。最「正式」，像真的訃聞。 |
| **B 毛筆**（定案） | `logo/logo-B-brush.png` | 毛筆字、墨暈、朱砂印。最有手感，在小尺寸也最好讀。 |
| C 紙紮字 | `logo/logo-C-paper.png` | 每個字像剪紙糊上去，底下襯紅紙、竹篾條。最有紙紮鋪味道，但比較像招牌。 |

- `logo/options-sheet.png`：三個方向並排。
- `logo/options-on-capsule.png`：三個方向放在主膠囊圖上的樣子。

換方向：在 `src/` 裡跑 `./caps.sh a out-a`（或 `c`），全部膠囊圖會用新 logo 重新產生。

## 商店頁（Store）

| Steam 欄位 | 尺寸 | 檔案 | 備註 |
|---|---|---|---|
| Header Capsule | 920×430 | `store/header_capsule.png` | 商店頁最上面那張。不放英文副標，避免太小看不清。 |
| Small Capsule | 462×174 | `store/small_capsule.png` | 搜尋結果、清單用。Logo 要佔大部分面積。 |
| Main Capsule | 1232×706 | `store/main_capsule.png` | 首頁推薦輪播。 |
| Vertical Capsule | 748×896 | `store/vertical_capsule.png` | 季節特賣等直式版位。 |
| Page Background | 1438×810 | `store/page_background.png` | 商店頁背景，不放字。 |
| Screenshots | 1920×1080，至少 5 張 | `screenshots/*.png` | 共 10 張，建議照檔名順序上傳。 |
| 社群圖示 | 184×184 | `store/community_icon.jpg` | 跟桌面版 icon 同一個圖。 |
| 客戶端圖示 | 32×32 `.ico` | `store/client_icon.ico` | |

## 收藏庫（Library）

| Steam 欄位 | 尺寸 | 檔案 | 備註 |
|---|---|---|---|
| Library Capsule | 600×900 | `library/library_capsule.png` | |
| Library Header | 920×430 | `library/library_header.png` | 跟 Header Capsule 同一張。 |
| Library Hero | 3840×1240 | `library/library_hero.png` | **不能有字和 logo**。角色放在中間偏右，左邊留給 Steam 疊 logo。 |
| Library Logo | 1280×720 透明 PNG | `library/library_logo.png` | 上傳後要在後台拖曳 logo 在 Hero 上的位置（建議左下）。 |

## 截圖說明

| 檔名 | 內容 |
|---|---|
| 01-boss-kitchen | 尾七・你家的廚房，Boss「娘」（紙嫁衣） |
| 02-wedding-hall | 四七・冥婚喜堂 |
| 03-boss-road | 頭七・Boss 開路神 |
| 04-procession | 五七・牽亡陣 |
| 05-wuchang | 鬼神房：紙糊的黑白無常 |
| 06-ferry | 六七・地府渡口（下雨的水面） |
| 07-hub | 靈堂（每次死掉回來的地方） |
| 08-effigy-shop | 二七・紙紮鋪 |
| 09-road-combat | 頭七・送葬路 |
| 10-grave-plaza | 三七・墓埕 |

Steam 規定截圖要是遊戲實際畫面，不能是概念圖或膠囊圖。這 10 張都是遊戲直接截圖，畫面上的 HUD 有保留。

## 預告片

`trailer/seventh-funeral-trailer.mp4`：約 60 秒、1920×1080、30fps、H.264 + AAC。

結構：
1. 開場字卡（遊戲開場的原文）：「白坑村的規矩是這樣的：死人要辦七次葬禮，釘七根鎮魂釘，才不會回來。」
2. 棺材裡醒來（眼睛睜開的視角），疊「你是陳阿生」。
3. 靈堂 → 七個區域快速剪接（送葬路、紙紮鋪、墓埕、冥婚喜堂、牽亡陣、渡口、廚房）。
4. 字卡「嗩吶響了。有人在門外，喊你的名字。」→ 突臉。
5. 字卡「不要回應。」→ 鬼神房、三個 Boss。
6. 結尾 logo、類型、加入願望清單、大老鷹工作室（2026-12-07 改名，直接把新名字疊在舊預告片的結尾字卡上）。

音樂是遊戲裡的配樂（即時錄下來的），加上合成的鑼聲和突臉音效。

上傳建議：
- Steam 會自己轉檔，上傳這個 mp4 就可以。
- 第一支預告片會自動播放，而且是靜音開始，所以畫面本身要看得懂。字卡都有中英文。
- 建議在後台勾選「適合 Steam 首頁自動播放」。

## 重新產生素材

`src/` 裡是產生這些素材的腳本，需要 Node、Playwright 和 ffmpeg，字型用 `@fontsource` 套件。

- `logo.html?v=a|b|c`：三個 logo 方向（SVG 濾鏡做墨暈、印刷、紙纖維）。
- `capsule.html?w=&h=&layout=&logo=`：膠囊圖模板；`caps.sh` 一次產生全部尺寸。
- `shots.js`：在遊戲裡擺好場景後拍 1920×1080 截圖。
- `rec.js` + `clips.js`：用虛擬時鐘一格一格錄預告片畫面（不受電腦速度影響，保證 30fps 流暢）。
- `music.js`：即時錄遊戲配樂。
- `sfx.py`：合成鑼聲、突臉音效。
- `assemble.py`：把畫面、字卡剪接成一支片。
