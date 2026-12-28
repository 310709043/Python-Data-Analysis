# AI 直播

在你自己的電腦上跑的 AI 直播工具，有三種模式：

| 模式 | 做什麼 | 可以播到哪裡 |
| --- | --- | --- |
| AI 帶貨 | AI 主播輪流介紹商品，穿插回答留言 | YouTube、Facebook、Instagram；蝦皮請先問客服 |
| 自動內容台 | 輪播你的文章和新聞標題 | YouTube、Facebook、Instagram |
| 真人＋AI 助手 | 你出鏡，AI 給建議回答、字幕、提詞機，不出聲 | 全部，包括 TikTok |

TikTok 的賣家規範禁止在直播中使用 AI 語音，所以勾選 TikTok 時，前兩種模式會被擋下來。

## 第一次使用

需要 Python 3.10 以上。

**1. 安裝免費語音**（約 160 MB，在自己電腦上跑，MIT 授權可商用）

```bash
python3 -m pip install sherpa-onnx opencc-python-reimplemented
```

```bash
python3 ai_live/setup_voice.py
```

**2. 啟動**，這個終端機不要關

```bash
python3 ai_live/server.py
```

**3. 試播**：打開 <http://127.0.0.1:8770>，選「AI 帶貨」按「開始」，再點「開啟直播畫面」。
瀏覽器要點一下畫面才會出聲。在留言來源選「測試」，輸入「咖啡多少錢？」，主播就會回答。

**4. 接上 OBS**：新增「瀏覽器」來源，網址填 `http://127.0.0.1:8770/overlay`，
寬高填 1920×1080（直式填 1080×1920），勾選「透過 OBS 控制音訊」。
真人模式的背景是透明的，把這個來源疊在鏡頭上面。
同時開著瀏覽器預覽會聽到兩次聲音，預覽網址加上 `?mute` 就不會。

## 換成你的內容

建議把 `data` 資料夾複製成 `my_shop` 再改。有 `my_shop` 時程式會自動用它，而且它不會進 git，
商品圖和價格不會被公開。改完按控制台的「重新載入資料」。

### 商品管理頁

打開 `http://127.0.0.1:8770/products`，可以改價格、庫存、規格、介紹稿和常見問答，上傳照片與實拍影片，調整介紹順序，上架、下架，以及切換試播和正式售價。

- 存檔後直播馬上用新資料：還沒說的台詞和排隊中的回答都會換成新價格。正在說的那一句會說完。
- 改過價格或介紹稿的台詞，原本做好的說話影片會停用，改用語音加待機畫面，要重做影片才會恢復。
- 每次存檔前會把上一版備份成 `products.json.bak`。
- 使用範例資料時不能修改，要先有 `my_shop`。

也可以直接改檔案，改完按控制台的「重新載入資料」：

| 檔案 | 內容 |
| --- | --- |
| `products.json` | 商品、價格、庫存、運費、規格、常見問答。價格還沒決定先填 `null`，填齊才能開播。最外層加 `"trial": true` 就是試播，畫面和語音會標明測試價 |
| `images/` | 商品圖，在商品裡寫 `"image": "檔名.webp"`（支援 webp、png、jpg） |
| `videos/` | 商品實拍影片，用款號當檔名：`03.mp4`，或輪流播放的 `03-1.mp4`、`03-2.mp4`（支援 mp4、mov、webm）。介紹到那一款就自動播放，一律靜音；沒有影片或播不出來就用商品圖。橫拍最好看。iPhone 請先把「設定 → 相機 → 格式」改成「最相容」再拍，預設的 HEVC 格式 OBS 可能播不出來 |
| `host/show-03.mp4` | 主播起身拿商品的展示片段（含聲音），介紹那一款之前先播。在商品裡寫 `"show": {"video": "show-03.mp4", "text": "影片裡說的話", "seconds": 12.2}`。商品的樣子要和實物一致，不像就不要用 |
| `content/*.txt` | 自動內容台的文章，空一行就是一段，照檔名順序播 |
| `talk_script.txt` | 真人模式的提詞機 |

其他設定：把 `config.example.json` 複製成 `config.json`（有 `my_shop` 就放在裡面）再改，改完要重新啟動。

- `host_name`：主播名字
- `planned_hours`：預計播幾小時，用來分配 YouTube 免費額度
- `theme`：直播畫面的顏色 `wall`、`floor`、`ink`、`paper`、`accent`，和 `images/` 裡的背景圖 `background`
- `blocked_words`：含有這些詞的留言不會顯示，AI 也不會說
- `feeds`：新聞 RSS，例如 `[{"name": "來源名稱", "url": "https://…"}]`。只會唸標題，請確認來源允許這樣使用

## 讀取 YouTube 留言

1. 到 [Google Cloud Console](https://console.cloud.google.com/) 建立專案，啟用「YouTube Data API v3」，建立 API 金鑰。
2. 用金鑰啟動：

   ```bash
   YOUTUBE_API_KEY=你的金鑰 python3 ai_live/server.py
   ```

3. 開播後，把直播網址貼到控制台按「連接」。

免費額度每天 10,000 單位，讀一次留言用 5 單位。播 3 小時大約每 6 秒讀一次，播 24 小時大約每 48 秒讀一次。

其他平台目前要在控制台手動貼上留言。

## 讓 AI 回答資料以外的問題（選用）

沒有開啟時，主播只回答商品資料和常見問答裡有的內容。要用免費的本機 AI，先安裝 [Ollama](https://ollama.com)：

```bash
ollama pull qwen3:4b
```

然後在 `config.json` 寫：

```json
{"llm": {"enabled": true}}
```

也可以換成其他相容 OpenAI 格式的服務，改 `base_url`、`model`，並用 `api_key_env` 指定存放金鑰的環境變數名稱。

- 價格、庫存、運費、規格永遠直接取自 `products.json`，不經過 AI。
- AI 的回答如果出現資料裡沒有的數字、網址或禁用詞，會整句丟掉。這擋不住所有錯誤，所以預設要你按過才會說出去。

## 換成擬真數位人（選用）

直播時播放事先做好的說話影片，所以播出的電腦不需要顯示卡。

1. 填好售價，執行 `python3 ai_live/host_lines.py`，會列出所有固定台詞並產生語音到 `my_shop/host/audio/`。
2. 用任何對嘴工具，把主播照片和每個 wav 做成影片，存成 `my_shop/host/<同樣的編號>.mp4`（或 `.webm`）。
3. 把沒說話時的畫面存成 `my_shop/host/idle.mp4`，或放一張照片 `host.jpg`。橫式畫面請讓人物站在左邊。
4. 按控制台的「重新載入資料」。

改了價格或文案，那一句的舊影片會自動停用，要重做。沒有影片的台詞（庫存、AI 自由回答、插播）會用語音搭配待機畫面，嘴巴不會動。

人物請用虛構的臉，或取得本人書面同意的影像。擬真人物在 YouTube 開播時要勾選 AI 內容揭露。

## 開播前請知道

- 畫面左上角會一直標示「AI 主播」，開場也會說明，請不要拿掉。
- 各平台規則會變，開播前請看一次官方說明：
  [TikTok 賣家規範](https://seller-us.tiktok.com/university/essay?knowledge_id=4581457528243969&lang=en)、
  [TikTok 直播營利規範](https://www.tiktok.com/live/creators/en-US/rules_and_guidance/live_monetization_guidelines)、
  [YouTube AI 內容揭露](https://support.google.com/youtube/answer/14328491)。
- 範例文章只夠播幾分鐘。長時間重複播放同樣內容，可能影響推薦和營利資格。
- macOS 沒裝開源語音時會先用系統內建語音，只適合試聽。

## 測試

```bash
python3 -m pytest ai_live/tests
```
