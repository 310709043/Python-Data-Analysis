# 第七次葬禮：零預算上架計畫（2026-12-07）

> 對象：一人開發（大老鷹工作室），Steam PC 付費遊戲＋免費試玩版（頭七、二七）。預算：只付 Steam 上架費。
> 所有費用、日期都是 2026-12-07 查的，**送出前請再到官方頁面確認一次**（Valve 的 Steamworks 文件這次在雲端環境打不開，下面 Valve 的條款是從搜尋結果裡引用 Valve 官方頁面的內容）。

## 一、查過的條款

| 管道 | 條款 | 來源 |
|---|---|---|
| Steam 上架費 | 每款遊戲 100 美元，不退；遊戲在 Steam 的調整後總收入到 1,000 美元以後，會在之後的撥款裡還給你 | [Steamworks：App Fee](https://partner.steamgames.com/doc/gettingstarted/appfee) |
| Steam 新開發者等待期 | 付上架費後 **30 天**才能發售 | [Steam Direct](https://partner.steamgames.com/steamdirect) |
| Steam「即將推出」頁 | 新遊戲的商店頁至少要掛「即將推出」**2 週**才能發售；商店頁審核通常 3～5 個工作天，建議提早 7 天送審 | [Steamworks：Coming Soon](https://partner.steamgames.com/doc/store/coming_soon)、[Releasing](https://partner.steamgames.com/doc/store/releasing) |
| Steam 新品節 2027 年 2 月 | **已取消**（Valve 2026-11-30 宣布，不辦替代活動，已報名的會自動取消） | [VGC](https://www.videogameschronicle.com/news/valve-has-cancelled-its-february-2027-steam-next-fest-so-it-can-take-time-to-improve-how-it-works/)、[SteamDB](https://steamdb.com/en/steam/steam-next-fest-february-2027-cancelled) |
| Steam 新品節 2027 年 6 月 | 6/14～6/21，報名截止 **2027-04-25** | [Market Your Indie](https://marketyourindie.com/learn/steam-next-fest-dates-and-deadlines)、[Nacionale](https://www.nacionale.com/en/articles/is-steam-next-fest-canceled-february-2027-june-2027-dates-why) |
| Steam 恐怖主題特賣（Scream Fest） | 只收恐怖遊戲；2026 年是 10/26～11/2。2027 年的日期還沒公布，通常也在萬聖節前後 | [Steamworks：Halloween 2026](https://partner.steamgames.com/doc/marketing/upcoming_events/themed_sales/steam_halloween_2026) |
| itch.io | 平台分成由你自己設（預設 10%，可以設 0%）；免費試玩不用分成；提領最少 5 美元，審核 7～14 天 | [itch.io：Payments](https://itch.io/docs/creators/payments) |
| CrazyGames、Poki 這類網頁遊戲平台 | 靠廣告分潤，要接它們的 SDK；CrazyGames 審核會擋「不符合 PEGI-12」的內容。本作有死亡、喪葬、突臉，**不適合**，也不需要 | [CrazyGames FAQ](https://docs.crazygames.com/faq/)、[Requirements](https://docs.crazygames.com/requirements/intro/) |
| 台灣在地活動 | 「東亞獨立遊戲慶典」2026 年在 Steam 上辦（8/5～8/19，550 款、上百款試玩、50 位以上實況主接力）；巴哈姆特有補助台灣獨立團隊參展 | [巴哈姆特 GNN](https://gnn.gamer.com.tw/detail.php?sn=309377) |
| 2027 鬼月 | 2026 年鬼門開是 8/13、中元 8/27。2027 年大約早 11 天，**8 月初**（以中央氣象署的農曆日曆為準） | [TVBS 健康 2026 中元普渡](https://health.tvbs.com.tw/nutrition/364951)、[工商時報](https://www.ctee.com.tw/news/20260825701533-430903)、[香港天文台 2027 農曆對照表](https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2027e.pdf) |

**沒有綁約的地方。** 這份計畫裡沒有獨占條款要簽。如果之後有發行商或平台要你獨占，先停下來比較。

## 二、上架順序（附日期）

這是付費的 Steam 遊戲，不是手機廣告遊戲，所以順序和一般小遊戲不一樣：**先開 Steam 商店頁收願望清單**，網頁版只當試玩和找人回饋用。

| 什麼時候 | 做什麼 | 為什麼 |
|---|---|---|
| **現在～12 月底** | 1. 申請 Steamworks、付 100 美元、填稅務和銀行。<br>2. 商店頁送審，掛上「即將推出」。圖片、預告片、簡介 `art/steam/`、`store/` 都有了。<br>3. 30 天等待期從付費那天開始算，越早付越好。 | 商店頁越早上線，願望清單收越久。玩家只能在有商店頁之後才加得了願望清單。 |
| **12 月～1 月** | 1. 試玩版放 itch.io（網頁版，免費，分成設 0%）。<br>2. 讓 5～10 個朋友玩（Claude 頁面或 itch.io），請他們錄下第一次玩的反應。<br>3. 照回饋修頭七、二七。 | 網頁版不用安裝，最快拿到真人的反應。朋友錄的反應影片也可以剪成短影片。 |
| **2 月** | Steam 試玩版建好（`npm run dist:demo-win -- --appid=...`），先**不要**公開，送審。 | 2 月的新品節取消了，不用趕。 |
| **3 月～4 月** | 1. 寫信給台灣恐怖遊戲實況主和 YouTuber（看過《返校》《還願》的那一群），附試玩版 Steam 金鑰。<br>2. **4/25 前報名 6 月新品節。** | 台灣民俗恐怖是實況主很愛的題材；新品節前先讓人看到。 |
| **5 月** | 試玩版公開。在巴哈姆特、PTT（Steam 板、C_Chat 板）、Reddit（r/HorrorGaming、r/roguelites、r/IndieDev）發文。 | 新品節前累積評價和討論。 |
| **6/14～6/21** | 參加新品節。那一週每天發一則短影片、開一次直播（自己打試玩版）。 | 新品節是零預算最大的曝光機會。 |
| **2027 年 8 月初（鬼月開始）** | **正式發售**。發售前 2 週以上商店頁要一直是「即將推出」（從 12 月就掛上了，不用擔心）。 | 鬼月本身就是話題：「鬼月玩台灣喪葬恐怖遊戲」。也可以報名同時段的東亞獨立遊戲慶典。 |
| **10 月** | 報名 Steam 恐怖特賣（Scream Fest），第一次打折。 | 恐怖遊戲一年最大的特賣。 |

> 如果 8 月趕不上，退一步就在 10 月恐怖特賣前發售；但**不要**在新品節前發售，正式發售後就不能參加新品節了。

## 三、不花錢的曝光：短影片

**頻率：** 一週 3 支（一人開發的話，每天一支會撐不住）。同一支影片同時發 TikTok、Instagram Reels、YouTube Shorts，再貼到巴哈姆特小屋。

**做法：**
- 第一秒就要有動作或聲音，不要片頭。
- 畫面上放一行大字當鉤子。
- 先給結果，再給過程（先突臉，再解釋規矩）。
- 遊戲裡的 F12 截圖、錄影就夠用，不用另外剪預告。

**3 個鉤子：**
1. **「台灣死人要辦七次葬禮」**：頭七的開場影片前 5 秒，加一行字「我做了一款遊戲，規矩只有一條：不要回應。」最後在「阿生——」那一聲切掉。
2. **突臉反應**：朋友第一次玩被突臉嚇到的實況畫面（要先問過他們）。字幕：「這是紙紮鋪。不要背對紙人。」
3. **民俗小知識**：每支 15 秒介紹一個真的習俗，例如牽亡陣、冥婚、香灰線、做七，最後接遊戲裡對應的那一章。鬼月前一個月每週發一支。

**可以重複用的素材：** 這次做的章節開場影片（每支 15 秒、五種語言）剛好就是短影片的長度，可以直接發。

## 四、怎麼賺錢

- **付費買斷，不放廣告、不做內購。** Steam 玩家對付費遊戲裡的廣告反感，評價會被拖累。
- **價格建議**：先看同類型的台灣恐怖獨立遊戲在 Steam 上怎麼定價，再用 Steam 的建議區域定價。發售首週打 10～20% 折。
- **試玩版免費**，存檔會帶到正式版（`desktop/README.md` 有寫）。
- **之後可以加**：原聲帶 DLC（嗩吶、哭調），等有人問再做。

## 五、什麼時候才花錢

- **願望清單還沒累積之前，不買廣告。** 幾百塊的廣告預算測不出任何東西。
- 唯一值得先花的錢：
  - Steam 上架費 100 美元（之後會退回來）。
  - 上架前請日文、韓文母語玩家各看一輪翻譯：可以用換試玩版金鑰的方式，不用付錢。
- 正式發售、有評價以後，如果想試廣告：
  - 一次只花一小筆，先訂好上限。
  - 願望清單或銷售沒有動就停。

## 六、這兩週要做的事

- [ ] 申請 Steamworks、付 100 美元（30 天等待期從今天開始算）
- [ ] 商店頁送審，掛「即將推出」
- [ ] 試玩版放 itch.io（網頁版、免費）
- [ ] 把 Claude 網頁試玩版分享給 5 個朋友，請他們錄第一次玩的反應
- [ ] 寫下 10 個台灣恐怖遊戲實況主的頻道，3 月寄試玩金鑰
- [ ] 在中央氣象署的日曆確認 2027 年鬼門開的日期，訂發售日
