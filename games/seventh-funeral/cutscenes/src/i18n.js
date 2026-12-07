// 影片字幕的翻譯：用 --props='{"lang":"en"}' 輸出各語言版本（預設繁中）
import {getInputProps} from 'remotion';

export const LANG = (getInputProps() || {}).lang || 'zh-TW';
export const LATIN = LANG === 'en' || LANG === 'ko'; // 拉丁字母和韓文不用中文那麼寬的字距

// 原文 → [简中, English, 日本語, 한국어]
const D = {
  '不要回應。': ['不要回应。', "Don't answer.", '返事をしてはいけない。', '대답하지 마.'],
  '第七次葬禮': ['第七次葬礼', 'The Seventh Funeral', '七度目の葬式', '일곱 번째 장례식'],
  '第八次葬禮': ['第八次葬礼', 'The Eighth Funeral', '八度目の葬式', '여덟 번째 장례식'],
  '白坑村的規矩：死人要辦七次葬禮。': ['白坑村的规矩：死人要办七次葬礼。', 'In Baikeng Village, the dead must be given seven funerals.', '白坑村の決まり。死者には七度の葬式を出す。', '바이컹 마을의 규칙: 죽은 이에게는 일곱 번 장례를 치른다.'],
  '釘七根鎮魂釘，才不會回來。': ['钉七根镇魂钉，才不会回来。', 'Seven soul-binding nails, or they come back.', '鎮魂釘を七本打たねば、戻ってくる。', '진혼 못 일곱 개를 박아야 돌아오지 않는다.'],
  '阿生……': ['阿生……', 'A-sheng…', 'アシェン……', '아성아……'],
  '辛苦了。': ['辛苦了。', 'You did well.', 'おつかれさま。', '수고했다.'],
  '第七根，要由親生的人來釘。你是她生的。': ['第七根，要由亲生的人来钉。你是她生的。', 'The seventh must be driven by blood kin. She bore you.', '七本目は、血を分けた者が打つ。お前はあの人が産んだ子だ。', '일곱 번째는 핏줄이 박아야 한다. 넌 그 사람이 낳은 자식이다.'],
  '阿生——': ['阿生——', 'A-sheng—', 'アシェン——', '아성아——'],
  '你終於睡著了。': ['你终于睡着了。', 'You finally fell asleep.', 'やっと眠ったね。', '드디어 잠들었구나.'],
  '隔天早上，陳家的阿生活過來了。': ['隔天早上，陈家的阿生活过来了。', "The next morning, the Chens' A-sheng came back to life.", '翌朝、陳家のアシェンが生き返った。', '이튿날 아침, 천씨네 아성이 살아났다.'],
  '他走路的樣子，有點像老人。': ['他走路的样子，有点像老人。', 'He walked a little like an old man.', 'その歩き方は、どこか年寄りのようだった。', '그의 걸음걸이는 어딘가 노인 같았다.'],
  '第八件壽衣，是倒著縫的。': ['第八件寿衣，是倒着缝的。', 'The eighth burial robe was sewn backward.', '八着目の死装束は、裏返しに縫われていた。', '여덟 번째 수의는 거꾸로 기워져 있었다.'],
  '你又醒了。棺材蓋是開著的。': ['你又醒了。棺材盖是开着的。', 'You wake again. The coffin lid is open.', 'また目が覚めた。棺の蓋は開いている。', '또 깨어났다. 관 뚜껑이 열려 있다.'],
  '阿生，釘。': ['阿生，钉。', 'A-sheng. Drive it in.', 'アシェン、打て。', '아성아, 박아라.'],
  '規矩是，第七根要由親生的人來釘。': ['规矩是，第七根要由亲生的人来钉。', 'The rule is, the seventh must be driven by blood kin.', '決まりでな、七本目は血を分けた者が打つ。', '규칙이 그래. 일곱 번째는 핏줄이 박아야 해.'],
  '你是她生的。': ['你是她生的。', 'She bore you.', 'お前はあの人が産んだ子だ。', '넌 그 사람이 낳은 자식이다.'],
  '出殯那天，走在棺材前面的人是你。': ['出殡那天，走在棺材前面的人是你。', 'On the day of the funeral, the one walking ahead of the coffin was you.', '出棺の日、棺の前を歩いていたのは、あなただった。', '발인하는 날, 관 앞에서 걸은 사람은 당신이었다.'],
  '阿財牽著你的衣角，他的腳上穿著自己的鞋。': ['阿财牵着你的衣角，他的脚上穿着自己的鞋。', 'A-tsai held on to your hem. He was wearing his own shoes.', 'アツァイがあなたの裾をつかんでいた。足には自分の靴を履いていた。', '아차이가 당신 옷자락을 붙잡고 있었다. 그의 발에는 제 신발이 신겨 있었다.'],
  '有一個哭聲跟了你們一路，很大聲，很好聽。': ['有一个哭声跟了你们一路，很大声，很好听。', 'A wailing followed you the whole way. Loud, and beautiful.', 'ひとつの泣き声が、ずっとついてきた。大きくて、きれいな声だった。', '곡소리 하나가 내내 따라왔다. 크고, 듣기 좋은 소리였다.'],
  '到了渡口，你看見娘站在船上，牽著一個很小的孩子。': ['到了渡口，你看见娘站在船上，牵着一个很小的孩子。', 'At the ferry, you saw Ma standing in the boat, holding a very small child by the hand.', '渡し場で、舟に立つ母さんが見えた。とても小さな子の手を引いていた。', '나루에 이르자 배 위에 선 엄마가 보였다. 아주 작은 아이의 손을 잡고 있었다.'],
  '娘——': ['娘——', 'Ma—', '母さん——', '엄마——'],
  '她沒有回頭。她沒有應你。': ['她没有回头。她没有应你。', "She didn't look back. She didn't answer you.", '母さんは振り返らなかった。応えなかった。', '엄마는 돌아보지 않았다. 대답하지 않았다.'],
  '她守住了。': ['她守住了。', 'She held on.', '母さんは、守り抜いた。', '엄마는 끝까지 지켰다.'],
  '真結局　換你喊她': ['真结局　换你喊她', 'True Ending · Your Turn to Call Her', '真エンディング　今度はあなたが呼ぶ', '진엔딩 · 이번엔 당신이 부를 차례'],
  // ---- 壞結局「留下來」 ----
  '你躺回棺材裡。棺材很窄，裡面還是溫的。': ['你躺回棺材里。棺材很窄，里面还是温的。', 'You lie back down in the coffin. It is narrow, and still warm.', 'あなたは棺に横たわり直した。棺は狭く、まだ温かい。', '당신은 다시 관 속에 누웠다. 관은 좁고, 아직 따뜻하다.'],
  '外面，娘在喊你。': ['外面，娘在喊你。', 'Outside, Ma is calling you.', '外で、母さんがあなたを呼んでいる。', '밖에서 엄마가 당신을 부르고 있다.'],
  '「阿生，你不要睡。」': ['「阿生，你不要睡。」', "“A-sheng, don't fall asleep.”", '「アシェン、寝ちゃだめ。」', '“아성아, 자면 안 돼.”'],
  '你沒有應。': ['你没有应。', "You didn't answer.", 'あなたは応えなかった。', '당신은 대답하지 않았다.'],
  '棺材蓋被推開一條縫。': ['棺材盖被推开一条缝。', 'The coffin lid slid open a crack.', '棺の蓋が、少しだけずらされた。', '관 뚜껑이 한 뼘쯤 밀려 열렸다.'],
  '有人躺了進來，靠著你。': ['有人躺了进来，靠着你。', 'Someone lay down beside you, pressed close.', '誰かが入ってきて、あなたに寄り添って横になった。', '누군가 들어와 당신에게 기대어 누웠다.'],
  '乖。': ['乖。', 'Good boy.', 'いい子だ。', '착하지.'],
  '隔天早上，棺材是空的。': ['隔天早上，棺材是空的。', 'The next morning, the coffin was empty.', '翌朝、棺は空だった。', '이튿날 아침, 관은 비어 있었다.'],
  '他把娘縫的壽衣，一件一件丟進灶裡。': ['他把娘缝的寿衣，一件一件丢进灶里。', 'He fed the burial robes Ma had sewn into the stove, one by one.', '彼は母さんが縫った死装束を、一枚ずつかまどにくべた。', '그는 엄마가 지은 수의를 한 벌씩 아궁이에 던져 넣었다.'],
  '壞結局': ['坏结局', 'Bad Ending', 'バッドエンド', '배드 엔딩'],
  '留下來': ['留下来', 'Stay', '残る', '남다'],
  // ---- 壞結局「應了」 ----
  '欸。': ['欸。', 'Yeah?', 'はい。', '응.'],
  '第一次，它近了一步。': ['第一次，它近了一步。', 'The first time, it came one step closer.', '一度目、それは一歩近づいた。', '첫 번째, 그것이 한 걸음 다가왔다.'],
  '第二次，一隻很冷的手搭在你肩膀上。': ['第二次，一只很冷的手搭在你肩膀上。', 'The second time, a very cold hand settled on your shoulder.', '二度目、とても冷たい手があなたの肩に置かれた。', '두 번째, 아주 차가운 손이 당신 어깨에 얹혔다.'],
  '第三次，你回頭了。': ['第三次，你回头了。', 'The third time, you turned around.', '三度目、あなたは振り返った。', '세 번째, 당신은 뒤를 돌아보았다.'],
  '背後站著的，是你自己。': ['背后站着的，是你自己。', 'The one standing behind you was you.', '後ろに立っていたのは、あなた自身だった。', '뒤에 서 있던 것은 당신 자신이었다.'],
  '出殯的隊伍走在送葬路上。': ['出殡的队伍走在送葬路上。', 'The procession walked the funeral road.', '葬列が野辺送りの道を進んでいく。', '상여 행렬이 상여 길을 따라 걸어갔다.'],
  '捧著遺照的是你。遺照裡的人，也是你。': ['捧着遗照的是你。遗照里的人，也是你。', 'You carried the portrait. The face in the portrait was yours too.', '遺影を抱えていたのはあなた。遺影の中の人も、あなただった。', '영정을 든 사람은 당신이었다. 영정 속 사람도 당신이었다.'],
  '娘跟在最後面，一直喊你的名字。': ['娘跟在最后面，一直喊你的名字。', 'Ma walked at the very back, calling your name the whole way.', '母さんは列の一番後ろで、ずっとあなたの名前を呼んでいた。', '엄마는 맨 뒤에서 따라오며 계속 당신 이름을 불렀다.'],
  '你沒有回頭。': ['你没有回头。', "You didn't look back.", 'あなたは振り返らなかった。', '당신은 돌아보지 않았다.'],
  '應了': ['应了', 'You Answered', '応えた', '대답했다'],
  // ---- 神秘關卡「判」 ----
  '燈下，有一隻老人的手在寫符。': ['灯下，有一只老人的手在写符。', "Under the lamp, an old man's hand was writing a talisman.", '灯りの下で、老人の手が符を書いていた。', '등불 아래에서 노인의 손이 부적을 쓰고 있었다.'],
  '寫的是你的名字。': ['写的是你的名字。', 'It was your name.', '書かれていたのは、あなたの名前だった。', '적힌 것은 당신의 이름이었다.'],
  '章上刻的名字，是鍾九。': ['章上刻的名字，是钟九。', 'The name carved on the seal: Zhong Jiu.', '印に彫られた名は、鍾九。', '도장에 새겨진 이름은 종주였다.'],
  '他把符摺成四折，': ['他把符折成四折，', 'He folded the talisman in four', '彼は符を四つに折り、', '그는 부적을 네 번 접어'],
  '貼在閻羅王的額頭裡面。': ['贴在阎罗王的额头里面。', "and slipped it inside the paper Yama's forehead.", '紙紮の閻魔の額の裏に貼りつけた。', '종이 염라대왕의 이마 안쪽에 붙였다.'],
  '閻羅王判的，是他早就寫好的。': ['阎罗王判的，是他早就写好的。', "Yama's verdict was one he had written long before.", '閻魔の裁きは、とうに彼が書いておいたものだった。', '염라대왕의 판결은 그가 오래전에 써 둔 것이었다.'],
  '判': ['判', 'Verdict', '判', '판결'],
  // ---- 章節開場 ----
  '第二次葬禮': ['第二次葬礼', 'The Second Funeral', '二度目の葬式', '두 번째 장례식'],
  '第三次葬禮': ['第三次葬礼', 'The Third Funeral', '三度目の葬式', '세 번째 장례식'],
  '第四次葬禮': ['第四次葬礼', 'The Fourth Funeral', '四度目の葬式', '네 번째 장례식'],
  '第五次葬禮': ['第五次葬礼', 'The Fifth Funeral', '五度目の葬式', '다섯 번째 장례식'],
  '第六次葬禮': ['第六次葬礼', 'The Sixth Funeral', '六度目の葬式', '여섯 번째 장례식'],
  '二七': ['二七', 'Second Seven', '二七日', '두 이레'],
  '三七': ['三七', 'Third Seven', '三七日', '세 이레'],
  '四七': ['四七', 'Fourth Seven', '四七日', '네 이레'],
  '五七': ['五七', 'Fifth Seven', '五七日', '다섯 이레'],
  '六七': ['六七', 'Sixth Seven', '六七日', '여섯 이레'],
  '尾七': ['尾七', 'Final Seven', '七七日', '마지막 이레'],
  '紙紮鋪': ['纸扎铺', 'Paper Effigy Shop', '紙紮屋', '종이 인형 가게'],
  '墓埕': ['墓埕', 'Grave Plaza', '墓前の広場', '묘 마당'],
  '冥婚喜堂': ['冥婚喜堂', 'Ghost Wedding Hall', '冥婚の式場', '영혼결혼 예식장'],
  '牽亡陣': ['牵亡阵', 'Soul-Leading Troupe', '牽亡陣', '견망진'],
  '地府渡口': ['地府渡口', 'Underworld Ferry', '冥府の渡し', '저승 나루'],
  '你家的廚房': ['你家的厨房', "Your Family's Kitchen", 'あなたの家の台所', '너희 집 부엌'],
  '二叔常去的紙紮鋪，簷下掛滿了紙人。': ['二叔常去的纸扎铺，檐下挂满了纸人。', 'The effigy shop Second Uncle always visited. Paper figures hang from every eave.', '叔父さんがよく通った紙紮屋。軒下には紙人形がずらりと吊るされている。', '작은아버지가 자주 들르던 종이 인형 가게. 처마 밑에 종이 인형이 가득 걸려 있다.'],
  '每一尊，都長得有點像你。': ['每一尊，都长得有点像你。', 'Every one of them looks a little like you.', 'どれも、少しだけあなたに似ている。', '하나같이 어딘가 당신을 닮았다.'],
  '墓埕的香灰線，一條一條畫到你的墓前。': ['墓埕的香灰线，一条一条画到你的墓前。', 'Lines of incense ash cross the plaza, one after another, right up to your grave.', '線香の灰の線が一本また一本、あなたの墓の前まで引かれている。', '향재로 그은 선이 한 줄 한 줄 당신의 무덤 앞까지 이어진다.'],
  '墓碑上的照片，是新洗的。': ['墓碑上的照片，是新洗的。', 'The photo on the headstone is freshly printed.', '墓石の写真は、焼いたばかりだ。', '묘비의 사진은 갓 인화한 것이다.'],
  '喜堂裡掛滿紅燈籠，桌上擺好了喜宴。': ['喜堂里挂满红灯笼，桌上摆好了喜宴。', 'Red lanterns fill the wedding hall. The banquet is already laid out.', '式場には赤い提灯が吊るされ、卓には祝宴が並んでいる。', '예식장에 붉은 등롱이 가득하고, 상에는 잔칫상이 차려져 있다.'],
  '喜帖上寫著你的名字。': ['喜帖上写着你的名字。', 'Your name is on the wedding invitation.', '招待状には、あなたの名前が書いてある。', '청첩장에 당신의 이름이 적혀 있다.'],
  '牽亡陣的法師在前面哭，鑼一響，誰都不能動。': ['牵亡阵的法师在前面哭，锣一响，谁都不能动。', 'The ritual master weeps at the front. When the gong sounds, no one may move.', '牽亡陣の法師が先頭で泣く。銅鑼が鳴ったら、誰も動いてはいけない。', '견망진의 법사가 앞에서 운다. 징이 울리면 아무도 움직여선 안 된다.'],
  '娘每天晚上，都在喊你的名字。': ['娘每天晚上，都在喊你的名字。', 'Every night, Ma calls your name.', '母さんは毎晩、あなたの名前を呼んでいる。', '엄마는 매일 밤 당신의 이름을 부른다.'],
  '黑水岸邊，紙人排著隊等船。': ['黑水岸边，纸人排着队等船。', "At the black water's edge, paper figures queue for the boat.", '黒い水の岸辺で、紙人形が列を作って舟を待っている。', '검은 물가에서 종이 인형들이 줄지어 배를 기다린다.'],
  '有人在你背後叫你。不要回頭。': ['有人在你背后叫你。不要回头。', "Someone behind you is calling you. Don't look back.", '誰かが後ろからあなたを呼んでいる。振り返ってはいけない。', '누군가 뒤에서 당신을 부른다. 돌아보지 마.'],
  '最後一次葬禮，在你家的廚房。': ['最后一次葬礼，在你家的厨房。', "The last funeral is held in your family's kitchen.", '最後の葬式は、あなたの家の台所で。', '마지막 장례식은 당신 집 부엌에서 치러진다.'],
  '娘在灶前等你。': ['娘在灶前等你。', 'Ma is waiting for you by the stove.', '母さんが、かまどの前であなたを待っている。', '엄마가 아궁이 앞에서 당신을 기다린다.'],
};
const COL = {'zh-CN': 0, en: 1, ja: 2, ko: 3};
export const t = (s) => (LANG in COL && D[s] ? D[s][COL[LANG]] : s);
// 標題底下那一行小字：中文版放英文，其他語言放中文原名
export const subTitle = () => (LANG === 'zh-TW' || LANG === 'zh-CN' ? 'THE SEVENTH FUNERAL' : '第七次葬禮');
// 大字在各語言的縮放與字距
export const big = (size, em) => (LANG === 'en' ? {fontSize: Math.round(size * .6), letterSpacing: '.06em'} : LANG === 'ko' ? {fontSize: Math.round(size * .72), letterSpacing: '.08em'} : LANG === 'ja' ? {fontSize: Math.round(size * .9), letterSpacing: `${em * .6}em`} : {fontSize: size, letterSpacing: `${em}em`});
// 影片裡寫在符上、刻在章上的字（不翻譯）
export const INWORLD = '判陳阿生留鍾九';
export const ALL_TEXT = () => Object.entries(D).map(([k, v]) => k + v.join('')).join('') + 'THE SEVENTH FUNERAL';
