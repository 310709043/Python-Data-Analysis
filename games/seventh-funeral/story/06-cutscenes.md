# 06 劇情動畫：分鏡與 AI 影片提示詞

四段劇情動畫的分鏡。劇情內容見 [05-endings.md](05-endings.md)。

兩條路線可以並行：

- **Remotion（已完成四段）**：用遊戲截圖＋像素動畫＋程式合成的聲音，直接做成影片。開場、表結局＋倒帶、真結局都已完成，見 [`../cutscenes/`](../cutscenes/README.md)。
- **AI 影片工具**（Vivideo.ai、可靈 Kling、Runway、Luma 等）：下面的提示詞。適合需要寫實運動的鏡頭（煙、水、布料）。

| 段落 | 長度 | 鏡頭數 | 什麼時候播 |
|---|---|---|---|
| A 開場「頭七」 | 約 55 秒 | 9 | 第一次按「開始」 |
| B 表結局「第七根釘」 | 約 45 秒 | 8 | 尾七打倒娘之後 |
| C 倒帶「第八次葬禮」 | 約 15 秒 | 3 | 緊接在 B 後面 |
| D 真結局「換你喊她」 | 約 70 秒 | 11 | 真結局最後 |

---

## 怎麼做（重要，先讀）

### 1. 用「圖生影片」，不要用「文生影片」

純文字生成的角色每個鏡頭都會長得不一樣。正確做法：

1. 打開網頁原型，擺好角色和鏡頭，截圖（瀏覽器開到最大，按 F11 全螢幕再截）。
2. 或把 `art/` 裡的 Pixelwright 角色圖放大 8 倍（用「最近鄰」放大，不要平滑），貼在場景截圖上。
3. 把這張圖當**第一格**，上傳到影片工具的 image-to-video，再貼下面的提示詞。

這樣角色、色調都會和遊戲一致。

### 2. 每個鏡頭 5 秒，多生幾次挑最好的

大部分工具一次只能生 5～10 秒。每個鏡頭生 3～4 個版本，挑最好的一個。手和臉最容易壞，壞掉就換角度，或把那一段剪掉。

### 3. 共用的風格提示詞

每個鏡頭的提示詞**前面都加上這一段**：

```
HD-2D style, pixel art characters in a miniature 3D diorama, tilt-shift depth of field,
dim candlelight and white paper lantern glow, teal shadows, warm orange highlights,
rural Taiwanese funeral at night, folk horror, quiet and ominous, film grain, slow camera movement,
```

**負面提示詞**（工具有這一欄就填）：

```
photorealistic, anime face, modern city, cars, text, subtitles, watermark, logo,
extra fingers, deformed hands, gore close-up, blood splatter, jump scare, fast cuts, bright daylight
```

### 4. 剪接

- 剪接用 CapCut（剪映）或 DaVinci Resolve（免費）。
- 聲音用遊戲裡的：嗩吶、鑼、木魚、喊魂「阿生……」。網頁原型開著時用 OBS 錄下來，或之後請作曲的人做。
- 字幕用遊戲的字型（思源宋體 Noto Serif TC），白字、無外框、慢慢淡入。
- **C 段不用另外生成**：把 B 段倒著放，再加一點雜訊和閃爍就好。

### 5. Steam 上架

遊戲裡用了 AI 生成的影片，商店頁的「AI 內容揭露」要勾選並說明（例如「部分劇情動畫以 AI 工具輔助生成，並經人工剪輯」）。不會因此被拒絕上架，但會公開顯示。

---

## A｜開場「頭七」（約 55 秒）

| # | 秒 | 畫面 | 提示詞（接在風格提示詞後面） | 運鏡 | 聲音／字幕 |
|---|---|---|---|---|---|
| A1 | 6 | 深夜的山村，竹林，霧，遠處一排白燈籠 | `a remote mountain village at midnight, bamboo forest, thick fog, a line of white paper lanterns glowing in the distance` | 極慢推近 | 風聲、遠處嗩吶 |
| A2 | 6 | 出殯的路，紙錢鋪滿地，被風吹起 | `a dirt road covered with yellow joss paper, the paper slowly lifting in the wind, no people` | 低角度往前滑 | 字幕：「白坑村的規矩：死人要辦七次葬禮。」 |
| A3 | 5 | 靈堂外觀，白布、門口掛「奠」字燈籠 | `a traditional funeral hall with white cloth banners, a large white lantern at the door, candlelight inside` | 固定，燈籠微晃 | 木魚 |
| A4 | 6 | 靈堂內，棺材在中央，兩旁站著紙紮童男童女 | `inside a funeral hall, a dark wooden coffin in the center, a pair of paper effigy children standing beside it, red candles` | 慢慢橫移 | 字幕：「釘七根鎮魂釘，才不會回來。」 |
| A5 | 6 | 白衣婦人跪在棺材邊，肩膀一抽一抽 | `a woman in white mourning clothes kneeling beside the coffin, her face hidden in her hands, shoulders trembling` | 從背後慢慢靠近 | 壓抑的哭聲 |
| A6 | 5 | 黃袍道士搖著銅鈴，臉在陰影裡 | `an old taoist priest in a yellow robe ringing a bronze bell, his face in shadow, incense smoke curling` | 仰角，固定 | 帝鐘聲 |
| A7 | 6 | 一根黑色的長釘被槌子敲進棺材蓋 | `a long black iron nail being hammered into a coffin lid, sparks of dust, extreme close-up` | 特寫，每敲一下震一下 | 三聲重敲（第三聲之後全靜音） |
| A8 | 6 | 棺材裡一片黑，只有一道縫透進燭光，一隻眼睛睜開 | `darkness inside a closed coffin, a thin line of candlelight through a crack, a young man's eye slowly opening` | 固定，極近 | 遠處的聲音：「阿生……」 |
| A9 | 5 | 標題 | （不用生成，黑底白字） | — | 字幕：「不要回應。」→ 標題「第七次葬禮」 |

## B｜表結局「第七根釘」（約 45 秒）

| # | 秒 | 畫面 | 提示詞 | 運鏡 | 聲音／字幕 |
|---|---|---|---|---|---|
| B1 | 6 | 舊廚房，灶前地上散著燒黑的紅色紙片 | `an old rural kitchen at night, a clay stove, burnt red paper scraps scattered on the floor, embers glowing` | 慢慢下搖到地面 | 紙燒的劈啪聲 |
| B2 | 5 | 一隻手鬆開，一根針從指間掉下，針上的黑線拉得很長 | `a woman's limp hand on the floor, a sewing needle slipping from her fingers, a long black thread trailing away` | 特寫 | 無聲 |
| B3 | 6 | 道士從黑暗中走出，腳步很輕 | `an old taoist priest stepping out of the darkness, his feet barely touching the floor, paper-thin silhouette` | 低角度，看腳 | 字幕：「辛苦了。」 |
| B4 | 6 | 道士把一根黑釘放進年輕人的手心 | `an old hand placing a black iron nail into a young man's open palm, candlelight` | 特寫 | 字幕：「第七根，要由親生的人來釘。」 |
| B5 | 6 | 新棺材的蓋子，釘子按上去，敲下 | `a new coffin lid, a nail pressed onto it and hammered down, dust rising` | 俯視 | 一聲重敲；遠處很小的聲音喊「阿生——」 |
| B6 | 5 | 黑畫面 | （不用生成） | — | 字幕：「你終於睡著了。」（停三秒） |
| B7 | 6 | 清晨，靈堂門口，一個穿壽衣的年輕人背影，跟弔唁的人鞠躬 | `early morning mist, a young man in white burial clothes bowing to villagers at the funeral hall door, seen from behind` | 遠景，固定 | 字幕：「他走路的樣子，有點像老人。」 |
| B8 | 5 | 靈堂角落，一件白衣服在地上，紅色慢慢沿著黑線滲進布裡 | `a white garment lying on the floor in a dark corner, a thin red line slowly soaking into the cloth along a black thread` | 極慢推近 | 嗩吶一聲長音，突然中斷 |

## C｜倒帶「第八次葬禮」（約 15 秒）

| # | 秒 | 畫面 | 做法 |
|---|---|---|---|
| C1 | 6 | B 段全部畫面快速倒放 | 剪接軟體裡把 B 段反轉、加速 4 倍，加雜訊和畫面跳格 |
| C2 | 5 | 跳回 A8：棺材裡，眼睛又睜開 | 直接重用 A8 |
| C3 | 4 | 黑底白字 | 字幕：「第八次葬禮」→「你又醒了。」，嗩吶倒著放 |

## D｜真結局「換你喊她」（約 70 秒）

| # | 秒 | 畫面 | 提示詞 | 運鏡 | 聲音／字幕 |
|---|---|---|---|---|---|
| D1 | 6 | 靈堂，所有蠟燭都是綠色的火 | `a funeral hall where every candle burns with a pale green flame, empty, deathly quiet` | 慢慢橫移 | 低頻嗡鳴 |
| D2 | 6 | 白衣婦人跪著，手按著一口棺材，臉在陰影裡 | `a woman in white kneeling with both hands pressed on a coffin lid, her face hidden in shadow, trembling` | 側面，固定 | 字幕：「阿生，釘。」 |
| D3 | 5 | 年輕人的手，握著黑釘，在發抖 | `a young man's trembling hand gripping a black iron nail, close-up, candlelight flickering` | 特寫 | 心跳聲 |
| D4 | 6 | 槌子落下（不要拍到釘進去的瞬間，畫面在落下前切黑） | `a wooden mallet raised high in silhouette against green candlelight` | 仰角 | 敲擊聲只出現在黑畫面上 |
| D5 | 6 | 天亮，送葬隊伍走在竹林路上，最前面的年輕人拿著舊孝杖 | `dawn, a small funeral procession walking down a bamboo forest road, a young man at the front holding an old wooden mourning staff` | 遠景，跟拍 | 嗩吶（正著吹的，第一次是明亮的調子） |
| D6 | 5 | 一個小男孩牽著年輕人的衣角 | `a small boy holding the hem of the young man's white mourning robe as they walk` | 低角度，從後面 | 字幕：「他的腳上穿著自己的鞋。」 |
| D7 | 6 | 竹林間，看不見人，但紙錢被一陣風吹起來一路飄 | `joss paper rising and flowing along the bamboo road as if carried by an invisible voice, morning light` | 跟著紙錢移動 | 女聲哭喪調（阿玉），很響亮、很好聽 |
| D8 | 6 | 黑水河的渡口，一艘小船，船上站著白衣婦人，牽著一個很小的孩子 | `a misty black river at dawn, a small wooden ferry boat, a woman in white standing on it holding the hand of a very small child, seen from the shore` | 岸上遠景，固定 | 水聲 |
| D9 | 5 | 年輕人在岸邊，張口喊 | `the young man standing at the riverbank, calling out across the water, seen from behind` | 背影 | 「娘——」 |
| D10 | 6 | 船慢慢遠去，婦人沒有回頭 | `the ferry slowly drifting into the fog, the woman does not turn around` | 固定，船消失在霧裡 | 字幕：「她沒有回頭。她沒有應你。」 |
| D11 | 7 | 黑底白字 | （不用生成） | — | 字幕：「她守住了。」→ 嗩吶收尾 |

---

## E｜壞結局「留下來」（42 秒）

| # | 秒 | 畫面 | 聲音／字幕 |
|---|---|---|---|
| E1 | 0–6 | 靈堂裡的棺材，慢慢推近 | 燭火。字幕：「你躺回棺材裡。棺材很窄，裡面還是溫的。」 |
| E2 | 6–14 | 從棺材裡往上看：天花板、白燈籠。娘的影子探進來，棺材蓋從旁邊推過來，只剩一條縫 | 遠處喊「阿生」、木頭摩擦。字幕：「外面，娘在喊你。」「「阿生，你不要睡。」」 |
| E3 | 14–18 | 黑，只剩那條縫 | 心跳。字幕：「你沒有應。」 |
| E4 | 18–26 | 縫被推開，光變成冷的綠；一隻老人的手（黃袖子）伸進來 | 字幕：「棺材蓋被推開一條縫。」「有人躺了進來，靠著你。」 |
| E5 | 26–30 | 黑底大字「乖」 | 老人的聲音，很近 |
| E6 | 30–37 | 隔天早上，空的靈堂 → 廚房的灶火 | 遠處像辦喜事的嗩吶。字幕：「隔天早上，棺材是空的。」「他把娘縫的壽衣，一件一件丟進灶裡。」 |
| E7 | 37–42 | 字卡：壞結局／留下來 | 鑼 |

## F｜壞結局「應了」（42 秒）

| # | 秒 | 畫面 | 聲音／字幕 |
|---|---|---|---|
| F1 | 0–7 | 夜裡的送葬路，霧 | 「阿生……」「欸。」 |
| F2 | 7–17 | 阿生站著；背後一個全黑的影子，喊一次就猛地近一步。第二步一隻黑手搭上肩膀，第三步阿生回頭 | 腳步。字幕：「第一次，它近了一步。」「第二次，一隻很冷的手搭在你肩膀上。」「第三次，你回頭了。」 |
| F3 | 17–21 | 特寫：背後那個人也是阿生，臉白得像紙 | 字幕：「背後站著的，是你自己。」 |
| F4 | 21–24 | 黑底大字「乖」 | 用你的聲音說 |
| F5 | 24–34 | 白天的送葬路：道士搖鈴在前，你捧著遺照（照片裡也是你），四個黑影抬棺，娘跪著落在最後 | 出殯嗩吶、鈴、娘一直喊。字幕三句 |
| F6 | 34–42 | 黑底「你沒有回頭。」→ 字卡：壞結局／應了 | 鑼 |

## G｜神秘關卡「判」（28 秒，第一次打倒紙糊的閻羅王時播）

| # | 秒 | 畫面 | 聲音／字幕 |
|---|---|---|---|
| G1 | 0–8 | 燭光下的桌子，一隻老人的手拿毛筆在黃紙上寫 | 毛筆、燭火。字幕：「燈下，有一隻老人的手在寫符。」「寫的是你的名字。」 |
| G2 | 8–15 | 符的特寫：紅字「判／陳阿生／留」一個一個寫出來，12.5 秒「鍾九」的章蓋下去，畫面震一下 | 蓋章聲。字幕：「章上刻的名字，是鍾九。」 |
| G3 | 15–22 | 紙糊的閻羅王黑臉：額頭的月牙畫反了，臉缺一角露出竹骨。摺好的符塞進額頭，月牙和眼睛變紅 | 摺紙、鑼。字幕：「他把符摺成四折，」「貼在閻羅王的額頭裡面。」 |
| G4 | 22–28 | 整張臉從下往上燒掉，紙灰往上飄 | 火。字幕：「閻羅王判的，是他早就寫好的。」 |

> 閻羅王是道士照廟裡的樣子糊出來的紙紮，不是真的神明。影片裡只拍紙、竹骨和道士的手。

## H｜章節開場：二七～尾七（各 15 秒）

第一次走出靈堂去辦那一章的葬禮時播（第八次葬禮不播；試玩版只有二七）。結構都一樣：

| 秒 | 畫面 | 字幕 |
|---|---|---|
| 0–6 | 那一區的遠景，慢慢推 | 第一句 |
| 6–11 | 近景，慢慢拉遠 | 第二句 |
| 11–15 | 字卡：第 N 次葬禮／二七／區域名 | 鑼＋一小段嗩吶 |

| 章 | 第一句 | 第二句 | 氣氛 |
|---|---|---|---|
| 二七　紙紮鋪 | 二叔常去的紙紮鋪，簷下掛滿了紙人。 | 每一尊，都長得有點像你。 | 紙沙沙響、飄紙錢 |
| 三七　墓埕 | 墓埕的香灰線，一條一條畫到你的墓前。 | 墓碑上的照片，是新洗的。 | 雨 |
| 四七　冥婚喜堂 | 喜堂裡掛滿紅燈籠，桌上擺好了喜宴。 | 喜帖上寫著你的名字。 | 走調的喜事嗩吶 |
| 五七　牽亡陣 | 牽亡陣的法師在前面哭，鑼一響，誰都不能動。 | 娘每天晚上，都在喊你的名字。 | 哭調、鑼、霧 |
| 六七　地府渡口 | 黑水岸邊，紙人排著隊等船。 | 有人在你背後叫你。不要回頭。 | 水聲、背後喊名字 |
| 尾七　你家的廚房 | 最後一次葬禮，在你家的廚房。 | 娘在灶前等你。 | 灶火、火星往上飄 |

---

## 之後可以加的

- ~~每章開頭的短片~~：做好了，見上面 H 段（頭七用開場影片）。
- **Steam 預告片**（30 秒）：A1、A7、A8 ＋ 遊戲實機戰鬥 ＋ D4 的黑畫面敲擊聲收尾。預告片一定要以**實機畫面為主**，Steam 玩家很在意這點。

---

## 開場「頭七」完整提示詞（用 Vivideo.ai 產生，可以直接複製）

設定：16:9、每段 5～6 秒。A1～A6 用**圖生影片**（先上傳第一格圖片），A7、A8 用**文生影片**。
負面提示詞已經拿掉「no blur」（移軸景深本來就要模糊），A3 也拿掉「no flicker」（要讓燭光閃）。

### A1｜深夜的山村（圖生影片，第一格：遊戲場景截圖或概念圖）

**Prompt**

```
A remote Taiwanese mountain village at midnight, bamboo forest and thick fog, a line of white paper funeral lanterns glowing far away. HD-2D style: pixel art in a miniature 3D diorama. Very slow push-in toward the lanterns, dim white lantern glow in fog, teal shadows, warm orange highlights, HD-2D pixel art diorama, tilt-shift depth of field, film grain, matching the source image exactly, quiet, ominous folk horror, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent, animating motion only while preserving the source image's subject, identity and composition.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no identity drift, no morphing, no photorealistic, no anime face, no modern buildings
```

### A2｜紙錢鋪地的出殯路（圖生影片，第一格：原型送葬路截圖）

**Prompt**

```
A dirt funeral road covered with yellow joss paper at night; the paper slowly lifts and drifts in the wind. No people. HD-2D pixel art diorama. Joss paper lifting and drifting forward in the wind, low-angle slow forward glide, white lantern glow, teal shadows, warm orange highlights, HD-2D pixel art diorama, tilt-shift depth of field, film grain, matching the source image exactly, eerie and lonely, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent, animating motion only while preserving the source image's subject, identity and composition.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no identity drift, no morphing, no people, no photorealistic
```

### A3｜靈堂外觀（圖生影片，只有燈籠和燭光在動）

**Prompt**

```
Exterior of a traditional rural funeral hall at night, white cloth banners at the entrance, a large white paper lantern hanging at the door, candlelight inside. HD-2D pixel art diorama. Only the lantern sways gently and the candlelight flickers, locked-off static frame, warm candlelight spilling from the doorway, teal night shadows, HD-2D pixel art diorama, tilt-shift depth of field, film grain, matching the source image exactly, still and foreboding, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent, animating motion only while preserving the source image's subject, identity and composition.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no low-quality artifacts, no identity drift, no morphing, no people, no photorealistic
```

### A4｜棺材與金童玉女（圖生影片，第一格：原型靈堂截圖）

**Prompt**

```
Inside a funeral hall: a dark wooden coffin in the center, a pair of paper effigy children (pixel art, painted faces, rosy cheeks) standing stiffly beside it, red candles burning. HD-2D pixel art diorama. Camera drifts sideways; the paper children stay perfectly still except one head turns one pixel toward the camera at the very end, slow lateral dolly, red candlelight, deep teal shadows, HD-2D pixel art diorama, tilt-shift depth of field, film grain, matching the source image exactly, uncanny and tense, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent, animating motion only while preserving the source image's subject, identity and composition.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no identity drift, no morphing, no realistic children, no anime face, no smiling
```

### A5｜跪著哭的娘（圖生影片，第一格：art/mother 放大 8 倍貼在靈堂截圖上）

**Prompt**

```
A woman in white hemp mourning clothes kneels beside a coffin with her face hidden in her hands, her shoulders trembling as she sobs. HD-2D pixel art character in a 3D diorama funeral hall. Her shoulders tremble twice, then she is still, slow push-in from behind her, single candle beside the coffin, soft rim light on the hood, teal shadows, HD-2D pixel art diorama, tilt-shift depth of field, film grain, matching the source image exactly, grief that feels wrong, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent, animating motion only while preserving the source image's subject, identity and composition.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no identity drift, no morphing, no visible face, no photorealistic
```

### A6｜搖鈴的道士（圖生影片，第一格：art/taoist-priest 放大 8 倍）

**Prompt**

```
An old taoist priest in a yellow robe with a black cap rings a small bronze bell, his face half hidden in shadow, incense smoke curling around him. HD-2D pixel art character in a 3D diorama funeral hall. He shakes the bell slowly; incense smoke curls, locked-off low angle, candlelight from below, deep shadows over the eyes, HD-2D pixel art diorama, tilt-shift depth of field, film grain, matching the source image exactly, calm but untrustworthy, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent, animating motion only while preserving the source image's subject, identity and composition.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no identity drift, no morphing, no real religious symbols, no readable talisman text, no photorealistic
```

### A7｜釘鎮魂釘（文生影片）

**Prompt**

```
Extreme close-up: a long black iron nail is hammered into a dark wooden coffin lid, dust jumping with each strike. Three slow hammer strikes drive the nail down; the frame shakes slightly on each strike, extreme close-up, locked off, small shake on impact, harsh single candle from the side, deep black shadows, chunky pixel-art texture, low resolution look, film grain, teal and orange grade, heavy, final, dreadful, horizontal 16:9 framing with balanced headroom, steady, physically coherent motion.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no hands with extra fingers, no blood, no photorealistic product ad
```

### A8｜棺材裡睜開的眼睛（文生影片）

**Prompt**

```
Total darkness inside a closed coffin; a thin line of candlelight leaks through a crack in the lid and falls across a young man's face; his eye slowly opens. One eye slowly opens and stares upward, extreme close-up, locked off, a single thin blade of warm candlelight in total darkness, chunky pixel-art texture, low resolution look, film grain, teal and orange grade, suffocating, breathless dread, horizontal 16:9 framing with balanced headroom, subtle, restrained motion that stays physically coherent.
```

**Negative prompt**

```
no text, no captions, no watermark, no distorted anatomy, no warped geometry, no duplicate objects, no jittery motion, no flicker, no low-quality artifacts, no blood, no zombie makeup, no photorealistic skin pores
```
