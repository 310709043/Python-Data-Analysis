# Steam 商店頁文字

五種語言各一個檔案，打開後把灰色框裡的內容整段複製到 Steamworks 的對應欄位：

| 檔案 | 語言 | 遊戲名稱 |
|---|---|---|
| [`zh-TW.md`](zh-TW.md) | 繁體中文（原稿） | 第七次葬禮 |
| [`zh-CN.md`](zh-CN.md) | 简体中文 | 第七次葬礼 |
| [`en.md`](en.md) | English | The Seventh Funeral |
| [`ja.md`](ja.md) | 日本語 | 七度目の葬式 |
| [`ko.md`](ko.md) | 한국어 | 일곱 번째 장례식 |

每個檔案都有四段：

- 遊戲名稱
- 簡短描述（Short Description）
- 關於這款遊戲（About This Game）
- 成人內容描述

下面是五種語言共用的設定。

## 寫的時候守的規則

- **數字都是遊戲裡實際有的**（2026-12-06，v0.36）：
  - 怪物圖鑑 60 種，含 8 個 Boss、4 隻稀有怪
  - 32 種祭品
  - 42 片劇情碎片
  - 7 區、7 條禁忌、2 個結局
  - 之後內容有增減，記得回來改。
- **沒做到的不寫**。這些都沒有寫進去：
  - 遊玩時數：還沒有人完整打完一輪。
  - 武器種類：目前只有哭喪棒。
  - 成就、雲端存檔：還沒接 Steam。
  - 突臉的開關：設定裡只有閃光和震動可以關。
- **不提別的遊戲**：不寫「像某某遊戲」。
- **不爆雷**：道士的真面目、第八次葬禮都沒寫，只留一句「打倒尾七的 Boss，不是結束」。
- **文化**：
  - 寫明村子、道士、符都是虛構的。
  - 神明都是紙紮。
  - 冥婚只當作題材提到，不寫成愛情。
- **避開 AI 腔**：不用「沉浸」「旅程」「揭開謎團」這類空話；每一句都要有具體的東西，例如紙錢、香灰線、鑼聲。

## 支援語言（Steamworks → 支援的語言）

| 語言 | 介面 | 完整語音 | 字幕 |
|---|---|---|---|
| 繁體中文 | ✅ | — | ✅ |
| 简体中文 | ✅ | — | ✅ |
| English | ✅ | — | ✅ |
| 日本語 | ✅ | — | ✅ |
| 한국어 | ✅ | — | ✅ |

- 遊戲沒有角色配音，「完整語音」五種都不要勾。
- 劇情影片有燒在畫面上的字幕，所以「字幕」要勾。

## 標籤（Steamworks → 標籤）

Steam 最多讓你挑 20 個，**越前面權重越高**。下面照建議順序排；實際名稱以後台的標籤清單為準，找不到的就跳過：

1. Action Roguelike
2. Roguelite
3. Horror
4. Psychological Horror
5. Hack and Slash
6. Pixel Graphics
7. 2.5D
8. Atmospheric
9. Dark
10. Story Rich
11. Multiple Endings
12. Supernatural
13. Mythology
14. Top-Down
15. Dungeon Crawler
16. Singleplayer
17. Replay Value
18. Controller

前三個決定你會被推薦給誰，最重要。

## AI 內容揭露（Steamworks → 內容調查 → AI 生成內容）

這段會顯示在商店頁上，而且**一定要照實寫**。下面是草稿，送出前請你逐條確認是不是真的：

- 劇情文字：「由開發者修改過」這句要你真的改過才能留。
- 翻譯：日文、韓文要請母語者看過，才能寫「由母語者校對」。

```text
This game was made by a solo developer with the help of AI tools. AI was used to help write much of the game's code, to draft story text and dialogue, to assist in drawing pixel art, to build the cutscene animations, and to produce first-draft translations. The developer directed the design and reviewed and edited the results. The game does not use AI to generate any content while you play.
```

中文對照（給你看的，不用貼）：

> 本作由一人開發，製作過程使用了 AI 工具：協助撰寫大部分程式碼、起草劇情與對話、協助繪製像素美術、製作劇情動畫，以及產生各語言翻譯初稿。設計方向由開發者決定，所有成果都經過開發者檢查與修改。遊戲進行中不會用 AI 即時生成任何內容。

## 系統需求（Steamworks → 系統需求）

**還不能填**：要先在幾台不同等級的電腦上實際跑過，才知道最低配備（盤點報告的 C7）。

已知的部分：

| 項目 | 最低 | 建議 |
|---|---|---|
| 作業系統 | Windows 10 64 位元 | Windows 10／11 64 位元 |
| 處理器 | 待測 | 待測 |
| 記憶體 | 待測 | 待測 |
| 顯示卡 | 支援 WebGL 的顯示卡（內顯待測） | 待測 |
| 儲存空間 | 約 500 MB（v0.35 安裝後 350 MB；v0.36 加了各語言字型和影片，重新打包後再量） | 同左 |
| 備註 | 不需要網路連線 | |

## 定價

- **US$14.99**，正式版直接賣，不走搶先體驗。
- 寫 14.99 不寫 15.00：Steam 上幾乎都是 .99 結尾，看起來是在「15 以內」，標籤頁、特賣頁上也比較整齊。
- 各國價格：在 Steamworks 定價頁按「套用建議價格」，讓 Steam 換算台幣、人民幣、日圓、韓元等。台灣、中國、韓國的建議價會比美國便宜，這是正常的。
- 參考：同類型、同規模的遊戲多在 9.99～19.99（例：Dead Estate 14.99、Detention 返校 11.99、Paper Bride 7.99、The Bridge Curse 19.99）。
- 首發折扣：Steam 允許發售當週打折，建議 10%（約 13.49）。之後要隔 30 天才能再打折；季節特賣可以到 20～30%。
- 發售後一年內不要降原價，用特賣調整就好。

## 上架前要確認

- [ ] 請日文、韓文母語者各看一次 `ja.md`、`ko.md`（跟遊戲內譯文一起看）。
- [ ] 截圖和預告片的語言：Steam 可以每種語言上傳不同的截圖。至少英文要有一組英文介面的截圖。
- [ ] 「即將推出」頁要在發售前**至少兩週**上線，越早開越能累積願望清單。
- [ ] 如果決定走搶先體驗，Steam 另外會要你回答一組搶先體驗問答（打算多久、正式版會多什麼、價格會不會變），到時候再寫。
