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
};
const COL = {'zh-CN': 0, en: 1, ja: 2, ko: 3};
export const t = (s) => (LANG in COL && D[s] ? D[s][COL[LANG]] : s);
// 標題底下那一行小字：中文版放英文，其他語言放中文原名
export const subTitle = () => (LANG === 'zh-TW' || LANG === 'zh-CN' ? 'THE SEVENTH FUNERAL' : '第七次葬禮');
// 大字在各語言的縮放與字距
export const big = (size, em) => (LANG === 'en' ? {fontSize: Math.round(size * .6), letterSpacing: '.06em'} : LANG === 'ko' ? {fontSize: Math.round(size * .72), letterSpacing: '.08em'} : LANG === 'ja' ? {fontSize: Math.round(size * .9), letterSpacing: `${em * .6}em`} : {fontSize: size, letterSpacing: `${em}em`});
export const ALL_TEXT = () => Object.entries(D).map(([k, v]) => k + v.join('')).join('') + 'THE SEVENTH FUNERAL';
