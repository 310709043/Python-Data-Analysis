// 壞結局「留下來」「應了」、神秘關卡「判」、二七～尾七的章節開場。分鏡見 story/06-cutscenes.md 的 E～H 段。
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, random} from 'remotion';
import {Still, Sprite, Joss, Fog, Flicker, Vignette, Grain, Bars, Caption, FadeBlack, SERIF, lin, Px, P, Rows} from './kit';
import {t, big, LATIN} from './i18n';
import {B1, OLD_HAND, OLD_PAL} from './Endings';
import ashengData from '../public/a-sheng.json';
import motherData from '../public/mother.json';
import priestData from '../public/taoist-priest.json';

const S = (sec) => Math.round(sec * 30);
export const STAY_FRAMES = S(42);
export const ANSWER_FRAMES = S(42);
export const YANLUO_FRAMES = S(28);
export const CHAPTER_FRAMES = S(15);

const Shots = ({shots}) => <>{shots.map(([C, a, b], i) => <Sequence key={i} from={S(a)} durationInFrames={S(b) - S(a)}><C /></Sequence>)}</>;
const Black = () => <AbsoluteFill style={{background: '#000'}} />;

// 結尾字卡：小字（壞結局）＋大字（結局名）
const EndCard = ({eyebrow, title, dur}) => {
  const f = useCurrentFrame();
  const out = lin(f, dur - 25, dur, 1, 0);
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF, color: '#efe8d8'}}>
      <div style={{textAlign: 'center'}}>
        <div style={{fontSize: 34, letterSpacing: LATIN ? '.14em' : '.6em', color: '#9a3328', opacity: lin(f, 12, 40, 0, 1) * out}}>{t(eyebrow)}</div>
        <div style={{marginTop: 28, ...big(118, .32), fontWeight: 900, opacity: lin(f, 38, 72, 0, 1) * out, textShadow: '0 0 46px rgba(150,20,10,.45)'}}>{t(title)}</div>
      </div>
    </AbsoluteFill>
  );
};

// 黑底中間一句話（不放在黑邊裡的那種）
const MidLine = ({text, dur, size = 52, color = '#efe8d8', glow = 'rgba(0,0,0,0)', shake = 0}) => {
  const f = useCurrentFrame();
  const o = Math.min(lin(f, 6, 26, 0, 1), lin(f, dur - 22, dur, 1, 0));
  const dx = shake ? (random(`ml${f}`) - .5) * shake : 0, dy = shake ? (random(`mly${f}`) - .5) * shake : 0;
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: SERIF, fontSize: size, color, opacity: o, letterSpacing: LATIN ? '.06em' : '.3em', textShadow: `0 0 40px ${glow}`, transform: `translate(${dx}px, ${dy}px)`}}>{t(text)}</div>
    </AbsoluteFill>
  );
};

// 「乖。」：老人的聲音，很近，字會微微抖
const Guai = ({dur}) => {
  const f = useCurrentFrame();
  const o = Math.min(lin(f, 4, 10, 0, 1), lin(f, dur - 30, dur, 1, 0));
  const j = Math.floor(f / 2), dx = (random(`gx${j}`) - .5) * 6, dy = (random(`gy${j}`) - .5) * 4;
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center'}}>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, rgba(120,20,10,.22), rgba(0,0,0,0) 45%)', opacity: o}} />
      <div style={{fontFamily: SERIF, fontWeight: 900, ...big(200, .1), color: '#d9cdb4', opacity: o, transform: `translate(${dx}px, ${dy}px) scale(${lin(f, 0, dur, 1, 1.08)})`, textShadow: '0 0 60px rgba(160,30,10,.55)'}}>{LATIN ? t('乖。') : t('乖。').replace(/。$/, '')}</div>
    </AbsoluteFill>
  );
};

// ======================= 壞結局「留下來」 =======================

// 從棺材裡往上看：天花板、白燈籠；棺材蓋從左邊推過來
const Coffin = ({lidR, ceiling = '#2a1d15', light = '255,170,90', lightK = 1, head = 0, crack = '#ffcf8a', hand = null, beamK = 1}) => {
  const f = useCurrentFrame();
  const sway = Math.round(Math.sin(f / 28) * 2);
  const L = 34, R = 126, T = 10, B = 80;
  const lr = Math.round(lidR);
  return (
    <Px>
      <rect width="160" height="90" fill="#050302" />
      {/* 開口看到的天花板 */}
      <P x={L} y={T} w={R - L} h={B - T} c={ceiling} />
      {[18, 30, 44, 60, 74].map((y) => <P key={y} x={L} y={y} w={R - L} h={2} c="#120b08" o={beamK} />)}
      <P x={L + 6} y={T} w={2} h={B - T} c="#120b08" o={beamK} /><P x={R - 10} y={T} w={2} h={B - T} c="#120b08" o={beamK} />
      {/* 白燈籠 */}
      <P x={96 + sway} y={T} w={1} h={14} c="#0c0806" />
      <P x={92 + sway} y={T + 14} w={9} h={12} c="#d8d0bd" o={.8 * lightK} /><P x={93 + sway} y={T + 13} w={7} h={1} c="#2a1d15" /><P x={93 + sway} y={T + 26} w={7} h={1} c="#2a1d15" />
      <P x={95 + sway} y={T + 17} w={3} h={6} c="#1a120e" o={.6 * lightK} />
      {/* 娘探頭進來（只有影子） */}
      {head > 0 && <g opacity={head}>
        <ellipse cx={68} cy={T + 2 + head * 8} rx={13} ry={11} fill="#0c0807" />
        <P x={60} y={T} w={16} h={Math.round(head * 6)} c="#0c0807" />
        <P x={64} y={Math.round(T + head * 12)} w={2} h={1} c="#cfc4ad" o={.35} /><P x={71} y={Math.round(T + head * 12)} w={2} h={1} c="#cfc4ad" o={.35} />
      </g>}
      {/* 棺材蓋 */}
      {lr > L && <g>
        <P x={L} y={T} w={lr - L} h={B - T} c="#1b100b" />
        {[22, 38, 54, 70].map((y) => <P key={y} x={L} y={y} w={lr - L} h={1} c="#0d0705" />)}
        <P x={lr - 1} y={T} w={1} h={B - T} c="#3a2418" />
      </g>}
      {lr >= R - 2 && <P x={R - 2} y={T} w={1} h={B - T} c={crack} o={.7 + .3 * Math.sin(f / 7)} />}
      {hand}
      {/* 棺材四壁 */}
      <polygon points={`0,0 ${L},${T} ${L},${B} 0,90`} fill="#22150e" />
      <polygon points={`160,0 ${R},${T} ${R},${B} 160,90`} fill="#1c110b" />
      <polygon points={`0,0 160,0 ${R},${T} ${L},${T}`} fill="#2b1a11" />
      <polygon points={`0,90 160,90 ${R},${B} ${L},${B}`} fill="#140c08" />
      {[8, 18, 28].map((x) => <line key={x} x1={x} y1={x * T / L} x2={x} y2={90 - x * (90 - B) / L} stroke="#160d08" strokeWidth={.6} />)}
      {/* 白色的壽被邊 */}
      <polygon points={`0,90 50,78 110,78 160,90`} fill="#cfc6b4" opacity={.18} />
    </Px>
  );
};

const St1 = () => (
  <AbsoluteFill>
    <Still src="hall_coffin.jpg" dur={180} from={{s: 1.02, x: 0, y: 0}} to={{s: 1.14, x: 0, y: 2}} filter="brightness(.85) saturate(.85)" />
    <Flicker amount={.16} y="55%" /><Fog opacity={.25} /><Vignette k={.85} />
    <FadeBlack inF={30} dur={180} />
  </AbsoluteFill>
);
const St2 = () => {
  const f = useCurrentFrame();
  const lid = lin(f, 70, 205, 34, 125, (x) => 1 - Math.pow(1 - x, 2.2));
  const head = Math.min(lin(f, 20, 70, 0, 1), lin(f, 150, 190, 1, 0));
  const lightK = lin(f, 120, 205, 1, .25);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Coffin lidR={lid} head={head} lightK={lightK} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 58% 35%, rgba(255,170,90,${.14 * lightK}), rgba(0,0,0,.55) 70%)`}} />
      <FadeBlack inF={20} dur={240} />
    </AbsoluteFill>
  );
};
const St3 = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Coffin lidR={125} ceiling="#000" lightK={0} beamK={0} />
    <AbsoluteFill style={{background: 'rgba(0,0,0,.6)'}} />
  </AbsoluteFill>
);
const St4 = () => {
  const f = useCurrentFrame();
  const lid = f < 30 ? 125 : lin(f, 30, 100, 125, 106, (x) => x * x);
  const hy = lin(f, 110, 195, -14, 34);
  const shake = f > 196 && f < 212 ? [Math.round((random(`s4${f}`) - .5) * 2), 0] : [0, 0];
  const dark = lin(f, 200, 240, 0, 1);
  const hand = f > 105 ? <Rows rows={OLD_HAND} x={110} y={Math.round(hy)} pal={OLD_PAL} /> : null;
  return (
    <AbsoluteFill style={{background: '#000', transform: `translate(${shake[0] * 12}px, 0) scale(${lin(f, 0, 240, 1.3, 1.6)})`, transformOrigin: '72% 40%'}}>
      <Coffin lidR={lid} ceiling="#1b2622" light="140,200,170" lightK={.25} crack="#9fc7b0" hand={hand} beamK={.6} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 74% 40%, rgba(140,210,180,.12), rgba(0,0,0,.7) 55%)'}} />
      <AbsoluteFill style={{background: '#000', opacity: dark}} />
    </AbsoluteFill>
  );
};
const St6 = () => (
  <AbsoluteFill>
    <Still src="hall_empty.jpg" dur={105} from={{s: 1.06, x: 0, y: 0}} to={{s: 1.12, x: -1, y: 0}} filter="brightness(1.25) saturate(.55) sepia(.35) contrast(.92)" />
    <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(255,215,160,.3), rgba(255,200,140,0) 60%)', mixBlendMode: 'screen'}} />
    <Fog opacity={.3} tint="255,240,220" />
    <FadeBlack inF={20} dur={105} />
  </AbsoluteFill>
);
const STAY_SHOTS = [
  [St1, 0, 6], [St2, 6, 14], [St3, 14, 18], [St4, 18, 26], [() => <Guai dur={S(4)} />, 26, 30], [St6, 30, 33.5], [B1, 33.5, 37],
  [() => <EndCard eyebrow="壞結局" title="留下來" dur={S(5)} />, 37, 42],
];
export const StayEnding = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile('stay.wav')} />
    <Shots shots={STAY_SHOTS} />
    <Grain amount={.08} />
    <Bars />
    <Caption text="你躺回棺材裡。棺材很窄，裡面還是溫的。" from={S(0.8)} to={S(5.6)} />
    <Caption text="外面，娘在喊你。" from={S(7)} to={S(10.2)} />
    <Caption text="「阿生，你不要睡。」" from={S(10.4)} to={S(13.6)} />
    <Caption text="你沒有應。" from={S(14.6)} to={S(17.6)} />
    <Caption text="棺材蓋被推開一條縫。" from={S(18.8)} to={S(21.8)} />
    <Caption text="有人躺了進來，靠著你。" from={S(22.2)} to={S(25.8)} />
    <Caption text="隔天早上，棺材是空的。" from={S(30.3)} to={S(33.3)} />
    <Caption text="他把娘縫的壽衣，一件一件丟進灶裡。" from={S(33.7)} to={S(36.9)} />
  </AbsoluteFill>
);

// ======================= 壞結局「應了」 =======================

const Night = ({src, dur, from, to, b = .5}) => (
  <Still src={src} dur={dur} from={from} to={to} filter={`brightness(${b}) saturate(.45) hue-rotate(-10deg) contrast(1.05)`} />
);
const An1 = () => (
  <AbsoluteFill>
    <Night src="road_low.jpg" dur={210} from={{s: 1.05, x: 0, y: 0}} to={{s: 1.16, x: 1, y: 1}} b={.55} />
    <AbsoluteFill style={{background: 'rgba(30,50,70,.25)', mixBlendMode: 'multiply'}} />
    <Fog opacity={.4} tint="150,170,190" /><Vignette k={.85} />
    <FadeBlack inF={30} dur={210} />
  </AbsoluteFill>
);
// 三步：每一步都很快，然後停住
const step = (f, marks, xs) => {
  let x = xs[0];
  marks.forEach((m, i) => { if (f >= m) x = lin(f, m, m + 9, xs[i], xs[i + 1], (k) => k * k); });
  return x;
};
const An2 = () => {
  const f = useCurrentFrame(); const sc = 12;
  const sx = step(f, [30, 120, 210], [180, 470, 760, 840]);
  const turned = f >= 226;
  const footY = 930;
  return (
    <AbsoluteFill>
      <Still src="road_low.jpg" dur={300} from={{s: 1.6, x: 6, y: -6}} to={{s: 1.66, x: 6, y: -6}} filter="blur(8px) brightness(.32) saturate(.4)" />
      <Fog opacity={.35} tint="150,170,190" />
      <Sprite sheet="a-sheng.png" data={ashengData} anim="idle" scale={sc} x={sx} y={footY - 44 * sc} style={{filter: 'brightness(0)', opacity: .92}} />
      <Sprite sheet="a-sheng.png" data={ashengData} anim="idle" scale={sc} x={1000} y={footY - 44 * sc} flip={turned} style={{filter: 'brightness(.8) saturate(.7)'}} />
      {f >= 120 && f < 226 && <div style={{position: 'absolute', left: 1000 + 12 * sc, top: footY - 31 * sc, width: 9 * sc, height: 3 * sc, background: '#07080a', borderRadius: 18, opacity: lin(f, 128, 140, 0, 1)}} />}
      <Vignette k={.9} />
      <FadeBlack inF={15} dur={300} />
    </AbsoluteFill>
  );
};
// 回頭：背後那個人是你，臉白得像紙
const An3 = () => {
  const f = useCurrentFrame(); const sc = 24;
  const j = Math.floor(f / 3), jx = f > 50 ? (random(`a3${j}`) - .5) * 10 : 0;
  return (
    <AbsoluteFill style={{background: '#030406'}}>
      <Sprite sheet="a-sheng.png" data={ashengData} anim="idle" scale={sc} x={1080} y={150 - 6 * sc} flip style={{filter: 'brightness(.55) saturate(.6)'}} />
      <Sprite sheet="a-sheng.png" data={ashengData} anim="idle" scale={sc} x={-160 + jx + lin(f, 0, 120, 0, 60)} y={150 - 6 * sc} speed={.2}
        style={{filter: 'grayscale(1) brightness(1.7) contrast(1.3)', opacity: .95}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 30% 45%, rgba(190,210,230,.12), rgba(0,0,0,.85) 70%)'}} />
      <FadeBlack inF={6} outF={10} dur={120} />
    </AbsoluteFill>
  );
};
// 出殯：道士在前面搖鈴，你捧著遺照，四個黑影抬棺，娘落在最後面
const An5 = () => {
  const f = useCurrentFrame(); const sc = 6; const footY = 905;
  const base = lin(f, 0, 300, -100, 1300, (k) => k);
  const people = [];
  const walker = (key, dx, extra = {}) => <Sprite key={key} sheet="a-sheng.png" data={ashengData} anim="walk" scale={sc} x={base + dx} y={footY - 44 * sc} offsetMs={dx * 7} {...extra} />;
  people.push(<Sprite key="pr" sheet="taoist-priest.png" data={priestData} anim="ring" scale={sc} x={base + 400} y={footY - 45 * sc} />);
  people.push(walker('me', 200));
  // 遺照（照片裡也是阿生：用同一張圖縮小）
  people.push(
    <div key="pt" style={{position: 'absolute', left: base + 200 + 26 * sc, top: footY - 27 * sc, width: 12 * sc, height: 15 * sc, background: '#0b0a0a', border: `${sc}px solid #111`, overflow: 'hidden', boxShadow: '0 0 0 2px #6b5a3a'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: sc * 2, height: 5 * sc, margin: '0 auto', width: 5 * sc, background: '#bdb6a6', borderRadius: '40% 40% 30% 30%'}} />
      <div style={{position: 'absolute', left: sc * 2, right: sc * 2, bottom: 0, height: 5 * sc, background: '#6f6a63'}} />
      <div style={{position: 'absolute', left: 0, top: 0, width: '100%', height: sc, background: '#000'}} />
    </div>,
  );
  for (let i = 0; i < 4; i++) people.push(walker(`b${i}`, -40 - i * 80 + (i % 2) * 10, {style: {filter: 'brightness(0)', opacity: .9}}));
  people.push(<div key="cf" style={{position: 'absolute', left: base - 330, top: footY - 38 * sc, width: 360, height: 70, background: 'linear-gradient(#5a1d14, #2e0e0a)', borderRadius: '10px 40px 40px 10px', border: '3px solid #1a0705'}} />);
  people.push(<Sprite key="ma" sheet="mother.png" data={motherData} anim="idle" scale={sc} x={base - 620 - lin(f, 0, 300, 0, 120)} y={footY - 46 * sc} style={{filter: 'brightness(.85)'}} />);
  return (
    <AbsoluteFill>
      <Still src="road_wide.jpg" dur={300} from={{s: 1.04, x: 0, y: 0}} to={{s: 1.1, x: -1, y: 0}} filter="brightness(.95) saturate(.3) sepia(.2) contrast(.95)" />
      <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(225,225,215,.28), rgba(0,0,0,0) 55%)', mixBlendMode: 'screen'}} />
      {people}
      <Joss count={30} seed="an5" speed={.4} />
      <Fog opacity={.35} tint="235,235,225" />
      <Vignette k={.7} />
      <FadeBlack inF={25} outF={25} dur={300} />
    </AbsoluteFill>
  );
};
const ANSWER_SHOTS = [
  [An1, 0, 7], [An2, 7, 17], [An3, 17, 21], [() => <Guai dur={S(3)} />, 21, 24], [An5, 24, 34],
  [() => <MidLine text="你沒有回頭。" dur={S(4)} size={50} />, 34, 38],
  [() => <EndCard eyebrow="壞結局" title="應了" dur={S(4)} />, 38, 42],
];
export const AnswerEnding = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile('answer.wav')} />
    <Shots shots={ANSWER_SHOTS} />
    <Grain amount={.08} />
    <Bars />
    <Caption text="阿生……" from={S(1.2)} to={S(3.8)} size={36} />
    <Caption text="欸。" from={S(4.4)} to={S(6.6)} />
    <Caption text="第一次，它近了一步。" from={S(7.8)} to={S(10.6)} />
    <Caption text="第二次，一隻很冷的手搭在你肩膀上。" from={S(10.9)} to={S(13.8)} />
    <Caption text="第三次，你回頭了。" from={S(14)} to={S(16.8)} />
    <Caption text="背後站著的，是你自己。" from={S(17.4)} to={S(20.8)} />
    <Caption text="出殯的隊伍走在送葬路上。" from={S(24.6)} to={S(27.3)} />
    <Caption text="捧著遺照的是你。遺照裡的人，也是你。" from={S(27.5)} to={S(30.7)} />
    <Caption text="娘跟在最後面，一直喊你的名字。" from={S(30.9)} to={S(33.8)} />
  </AbsoluteFill>
);

// ======================= 神秘關卡「判」 =======================

// 燭光下寫符：一隻老人的手、毛筆、黃紙上的紅字一點一點長出來
const STROKES = Array.from({length: 46}).map((_, i) => {
  const col = i < 14 ? 0 : i < 34 ? 1 : 2; // 判／陳阿生／留
  const y0 = [60, 66, 80][col], h = [6, 14, 5][col];
  return [70 + Math.floor(random(`kx${i}`) * 6), y0 + Math.floor(random(`ky${i}`) * h), random(`kw${i}`) < .4 ? 2 : 1];
});
const Y1 = () => {
  const f = useCurrentFrame();
  const n = Math.floor(lin(f, 30, 225, 0, STROKES.length, (k) => k));
  const cur = STROKES[Math.min(STROKES.length - 1, n)];
  const tx = cur[0] + Math.round(Math.sin(f * .7)), ty = cur[1] + Math.round(Math.cos(f * .9) * .6);
  const flame = .75 + .2 * Math.sin(f * .8) + .1 * random(`fl${Math.floor(f / 2)}`);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px style={{transform: `scale(${lin(f, 0, 240, 1.25, 1.45)})`, transformOrigin: '48% 72%'}}>
        <rect width="160" height="90" fill="#0a0706" />
        <P x={0} y={0} w={160} h={50} c="#0e0a08" />
        {[12, 25, 38].map((y) => <P key={y} x={0} y={y} w={160} h={1} c="#080504" />)}
        <P x={0} y={50} w={160} h={40} c="#2e1c12" />
        {[56, 63, 71, 80].map((y, i) => <P key={y} x={i * 7} y={y} w={160} h={1} c="#24150d" />)}
        {/* 黃紙 */}
        <P x={62} y={56} w={22} h={32} c="#c9a043" /><P x={63} y={57} w={20} h={30} c="#d9b24c" />
        <P x={63} y={57} w={20} h={1} c="#a62a1c" o={.7} /><P x={63} y={86} w={20} h={1} c="#a62a1c" o={.7} />
        {STROKES.slice(0, n).map(([x, y, w], i) => <P key={i} x={x} y={y} w={w} h={1} c="#a81e16" />)}
        {/* 硯台 */}
        <P x={40} y={70} w={12} h={7} c="#141214" /><P x={42} y={72} w={8} h={3} c="#050405" />
        {/* 蠟燭 */}
        <P x={124} y={40} w={4} h={18} c="#d6ccb6" /><P x={124} y={40} w={1} h={18} c="#efe7d4" />
        <P x={125} y={35} w={2} h={5} c="#ff9a3a" o={flame} /><P x={125} y={37} w={2} h={2} c="#ffe08a" o={flame} />
        <P x={120} y={58} w={12} h={2} c="#3a2617" />
        {/* 毛筆＋手 */}
        <line x1={tx + 1} y1={ty} x2={tx + 4} y2={ty - 16} stroke="#2a1a10" strokeWidth={1.2} />
        <P x={tx} y={ty - 1} w={1} h={2} c="#0a0505" />
        <Rows rows={OLD_HAND} x={tx - 4} y={ty - 25} pal={OLD_PAL} />
      </Px>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 66% 56%, rgba(255,160,70,${.16 * flame}), rgba(0,0,0,.82) 62%)`}} />
      <Flicker amount={.14} x="70%" y="45%" />
      <FadeBlack inF={30} dur={240} />
    </AbsoluteFill>
  );
};

// 符的特寫：判／陳阿生／留，最後蓋上「鍾九」的章
const Reveal = ({children, a, b, style}) => {
  const f = useCurrentFrame();
  const k = lin(f, a, b, 0, 100, (x) => x);
  return <div style={{clipPath: `inset(0 0 ${100 - k}% 0)`, ...style}}>{children}</div>;
};
const Y2 = () => {
  const f = useCurrentFrame(); const hit = S(12.5) - S(8);
  const sh = f >= hit && f < hit + 10 ? (random(`y2${f}`) - .5) * 26 : 0;
  const stamp = lin(f, hit - 4, hit, 1.7, 1, (k) => k * k), so = lin(f, hit - 4, hit, 0, .94);
  const red = '#a81e16';
  const col = {fontFamily: 'SevenSerifTC, ' + SERIF, fontWeight: 900, color: red, textAlign: 'center', lineHeight: 1};
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, #2a1a10, #060403 70%)', transform: `translate(${sh}px, ${sh * .6}px)`}}>
      <AbsoluteFill style={{transform: `scale(${lin(f, 0, 210, 1, 1.08)}) rotate(-1.2deg)`}}>
        <div style={{position: 'absolute', left: 960 - 200, top: 150, width: 400, height: 790,
          background: 'repeating-linear-gradient(83deg, rgba(120,80,20,.08) 0 2px, rgba(0,0,0,0) 2px 9px), linear-gradient(#ddb751, #cfa23e)', boxShadow: '0 20px 60px rgba(0,0,0,.7)'}}>
          <div style={{position: 'absolute', inset: 18, border: `4px solid ${red}`, opacity: .8}} />
          <Reveal a={8} b={45} style={{...col, position: 'absolute', top: 40, left: 0, right: 0, fontSize: 200}}>判</Reveal>
          <Reveal a={52} b={100} style={{...col, position: 'absolute', top: 268, left: 0, right: 0, fontSize: 90, letterSpacing: 0}}>
            {['陳', '阿', '生'].map((c) => <div key={c} style={{height: 96}}>{c}</div>)}
          </Reveal>
          <Reveal a={104} b={128} style={{...col, position: 'absolute', top: 584, left: 0, right: 0, fontSize: 140}}>留</Reveal>
          {f >= hit - 4 && <div style={{position: 'absolute', right: 22, bottom: 22, width: 96, height: 96, background: '#b3241a', opacity: so, transform: `scale(${stamp}) rotate(5deg)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 6px #e0c06a', mixBlendMode: 'multiply'}}>
            <div style={{fontFamily: 'SevenSerifTC, ' + SERIF, fontWeight: 900, fontSize: 40, color: '#e8cf86', lineHeight: 1.02, writingMode: 'vertical-rl'}}>鍾九</div>
          </div>}
        </div>
      </AbsoluteFill>
      <Flicker amount={.16} x="60%" y="40%" />
      <Vignette k={.8} />
      <FadeBlack inF={15} dur={210} />
    </AbsoluteFill>
  );
};

// 紙糊的閻羅王：黑紙臉、金冕、旒珠，額頭上倒過來的月牙；符從月牙塞進去
const Face = ({tal = 0, glow = 0, burnY = 99}) => {
  const f = useCurrentFrame();
  const by = Math.round(burnY);
  const tx = Math.round(118 - tal * 40), ty = Math.round(78 - tal * 50);
  return (
    <Px>
      <defs><clipPath id="burn"><rect x="0" y="0" width="160" height={Math.max(0, by)} /></clipPath></defs>
      <rect width="160" height="90" fill="#06060a" />
      <g clipPath="url(#burn)">
        {/* 臉、耳、鬍子 */}
        <ellipse cx={80} cy={52} rx={27} ry={33} fill="#15131a" />
        <P x={50} y={44} w={4} h={12} c="#121016" /><P x={106} y={44} w={4} h={12} c="#121016" />
        {Array.from({length: 9}).map((_, i) => <P key={i} x={66 + i * 3} y={66} w={1} h={20 + (i % 3) * 2} c="#2b2833" />)}
        {/* 破掉的角：看得到竹骨 */}
        <polygon points="56,70 64,78 58,84 53,74" fill="#06060a" />
        <P x={55} y={72} w={1} h={10} c="#8a7a52" /><P x={54} y={77} w={8} h={1} c="#8a7a52" />
        {/* 眉、眼、口 */}
        <polygon points="62,38 76,41 76,43 62,41" fill="#9a1f18" /><polygon points="98,38 84,41 84,43 98,41" fill="#9a1f18" />
        <P x={65} y={45} w={9} h={2} c="#e6dfcf" /><P x={86} y={45} w={9} h={2} c="#e6dfcf" />
        <P x={69} y={45} w={2} h={2} c={glow > .5 ? '#ff4a2a' : '#120a0a'} /><P x={89} y={45} w={2} h={2} c={glow > .5 ? '#ff4a2a' : '#120a0a'} />
        <P x={74} y={60} w={12} h={1} c="#7a1712" />
        {/* 額頭的月牙（倒過來） */}
        <Rows rows={['..xx', '.x..', '.x..', '..xx']} x={78} y={27} pal={{x: glow > 0 ? '#ff6a3a' : '#e7e2d6'}} />
        {/* 冕板＋旒 */}
        <P x={46} y={10} w={68} h={4} c="#b8902e" /><P x={46} y={10} w={68} h={1} c="#e2c260" />
        <P x={66} y={14} w={28} h={6} c="#1d1a22" />
        {Array.from({length: 12}).map((_, i) => (
          <g key={i}>{[0, 1, 2, 3].map((k) => <P key={k} x={48 + i * 6} y={16 + k * 3 + (i % 2)} w={1} h={2} c={k % 2 ? '#c4483f' : '#d9b24c'} />)}</g>
        ))}
        {/* 摺好的符 */}
        {tal < 1 && <g><P x={tx} y={ty} w={6} h={4} c="#d9b24c" /><P x={tx + 2} y={ty + 1} w={2} h={2} c="#a81e16" /></g>}
      </g>
      {/* 火線 */}
      {by < 90 && Array.from({length: 40}).map((_, i) => {
        const x = 40 + i * 2, j = Math.round((random(`bj${i}-${Math.floor(f / 3)}`) - .5) * 3);
        return <g key={i}><P x={x} y={by + j} w={2} h={1} c="#ff8a3a" /><P x={x} y={by + j - 1} w={2} h={1} c="#ffd27a" o={.6} /></g>;
      })}
      {glow > 0 && <ellipse cx={80} cy={29} rx={6} ry={4} fill="#ff4a2a" opacity={glow * .35} />}
    </Px>
  );
};
const Y3 = () => {
  const f = useCurrentFrame();
  const tal = lin(f, 25, 125, 0, 1);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${lin(f, 0, 210, 1.05, 1.22)})`, transformOrigin: '50% 35%'}}><Face tal={tal} glow={lin(f, 130, 160, 0, 1)} /></AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(80,140,110,.12), rgba(0,0,0,.6) 65%)'}} />
      <FadeBlack inF={20} dur={210} />
    </AbsoluteFill>
  );
};
const Y4 = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: 'scale(1.22)', transformOrigin: '50% 35%'}}><Face tal={1} glow={1} burnY={lin(f, 15, 150, 92, 4, (k) => k)} /></AbsoluteFill>
      <Flicker amount={.3} color="255,120,40" y="70%" />
      <Joss count={26} seed="y4" rise speed={1.1} />
      <FadeBlack outF={30} dur={180} />
    </AbsoluteFill>
  );
};
const YANLUO_SHOTS = [[Y1, 0, 8], [Y2, 8, 15], [Y3, 15, 22], [Y4, 22, 28]];
export const YanluoFilm = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile('yanluo.wav')} />
    <Shots shots={YANLUO_SHOTS} />
    <Grain amount={.08} />
    <Bars />
    <Caption text="燈下，有一隻老人的手在寫符。" from={S(0.8)} to={S(4.2)} />
    <Caption text="寫的是你的名字。" from={S(4.6)} to={S(7.7)} />
    <Caption text="章上刻的名字，是鍾九。" from={S(12.8)} to={S(14.9)} />
    <Caption text="他把符摺成四折，" from={S(15.6)} to={S(18.4)} />
    <Caption text="貼在閻羅王的額頭裡面。" from={S(18.6)} to={S(21.7)} />
    <Caption text="閻羅王判的，是他早就寫好的。" from={S(22.6)} to={S(27.2)} />
  </AbsoluteFill>
);

// ======================= 章節開場（二七～尾七） =======================

export const CHAPTERS = {
  1: {n: '二七', fun: '第二次葬禮', zone: '紙紮鋪', a: '二叔常去的紙紮鋪，簷下掛滿了紙人。', b: '每一尊，都長得有點像你。', wide: 'ch1_wide.jpg', low: 'ch1_low.jpg', tint: '255,180,110', fx: 'joss'},
  2: {n: '三七', fun: '第三次葬禮', zone: '墓埕', a: '墓埕的香灰線，一條一條畫到你的墓前。', b: '墓碑上的照片，是新洗的。', wide: 'ch2_bwide.jpg', low: 'ch2_blow.jpg', tint: '170,220,190', fx: 'rain'},
  3: {n: '四七', fun: '第四次葬禮', zone: '冥婚喜堂', a: '喜堂裡掛滿紅燈籠，桌上擺好了喜宴。', b: '喜帖上寫著你的名字。', wide: 'ch3_bwide.jpg', low: 'ch3_blow.jpg', tint: '255,90,70', fx: 'joss'},
  4: {n: '五七', fun: '第五次葬禮', zone: '牽亡陣', a: '牽亡陣的法師在前面哭，鑼一響，誰都不能動。', b: '娘每天晚上，都在喊你的名字。', wide: 'ch4_bwide.jpg', low: 'ch4_blow.jpg', tint: '230,210,190', fx: 'fog'},
  5: {n: '六七', fun: '第六次葬禮', zone: '地府渡口', a: '黑水岸邊，紙人排著隊等船。', b: '有人在你背後叫你。不要回頭。', wide: 'ch5_bwide.jpg', low: 'ch5_blow.jpg', tint: '120,180,220', fx: 'fog'},
  6: {n: '尾七', fun: '第七次葬禮', zone: '你家的廚房', a: '最後一次葬禮，在你家的廚房。', b: '娘在灶前等你。', wide: 'ch6_bwide.jpg', low: 'ch6_blow.jpg', tint: '255,140,70', fx: 'ember'},
};

const Rain = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: .5}}>
      {Array.from({length: 90}).map((_, i) => {
        const x = random(`rx${i}`) * 2000 - 40, sp = 38 + random(`rs${i}`) * 20, y = ((random(`ry${i}`) * 1200 + f * sp) % 1200) - 100;
        return <div key={i} style={{position: 'absolute', left: x - (y * .12), top: y, width: 2, height: 40 + random(`rl${i}`) * 30, background: 'rgba(200,225,215,.35)', transform: 'rotate(7deg)'}} />;
      })}
    </AbsoluteFill>
  );
};
const ChFx = ({fx, seed}) => fx === 'rain' ? <Rain /> : fx === 'joss' ? <Joss count={18} seed={seed} speed={.35} opacity={.8} /> : fx === 'ember' ? <Joss count={24} seed={seed} rise speed={.5} opacity={.7} /> : <Fog opacity={.45} />;

const ChWide = ({c}) => (
  <AbsoluteFill>
    <Still src={c.wide} dur={180} from={{s: 1.04, x: -1.5, y: 0}} to={{s: 1.14, x: 1.5, y: 1}} filter="brightness(.9) saturate(.85)" />
    <Flicker amount={.14} color={c.tint} y="50%" />
    <ChFx fx={c.fx} seed="cw" />
    <Fog opacity={.22} /><Vignette k={.8} />
    <FadeBlack inF={30} dur={180} />
  </AbsoluteFill>
);
const ChLow = ({c}) => (
  <AbsoluteFill>
    <Still src={c.low} dur={150} from={{s: 1.16, x: 1, y: -1}} to={{s: 1.05, x: -1, y: 0}} filter="brightness(.88) saturate(.85)" />
    <Flicker amount={.16} color={c.tint} y="55%" />
    <ChFx fx={c.fx} seed="cl" />
    <Vignette k={.85} />
    <FadeBlack inF={12} dur={150} />
  </AbsoluteFill>
);
const ChTitle = ({c}) => {
  const f = useCurrentFrame(); const out = lin(f, 100, 120, 1, 0);
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF, color: '#efe8d8'}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(${c.tint},.10), rgba(0,0,0,0) 40%)`, opacity: out}} />
      <div style={{textAlign: 'center'}}>
        <div style={{fontSize: 32, letterSpacing: LATIN ? '.16em' : '.6em', color: '#a89b80', opacity: lin(f, 8, 30, 0, 1) * out}}>{t(c.fun)}</div>
        <div style={{marginTop: 20, ...big(150, .2), fontWeight: 900, opacity: lin(f, 20, 44, 0, 1) * out, textShadow: `0 0 50px rgba(${c.tint},.35)`}}>{t(c.n)}</div>
        <div style={{marginTop: 26, fontSize: 40, letterSpacing: LATIN ? '.1em' : '.5em', color: '#cfc4ad', opacity: lin(f, 40, 62, 0, 1) * out}}>{t(c.zone)}</div>
      </div>
    </AbsoluteFill>
  );
};
const ChapterFilm = ({ci}) => {
  const c = CHAPTERS[ci];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Audio src={staticFile(`ch${ci}.wav`)} />
      <Sequence from={0} durationInFrames={S(6)}><ChWide c={c} /></Sequence>
      <Sequence from={S(6)} durationInFrames={S(5)}><ChLow c={c} /></Sequence>
      <Sequence from={S(11)} durationInFrames={S(4)}><ChTitle c={c} /></Sequence>
      <Grain amount={.07} />
      <Bars />
      <Caption text={c.a} from={S(0.8)} to={S(5.8)} />
      <Caption text={c.b} from={S(6.4)} to={S(10.8)} />
    </AbsoluteFill>
  );
};
export const Chapter1 = () => <ChapterFilm ci={1} />;
export const Chapter2 = () => <ChapterFilm ci={2} />;
export const Chapter3 = () => <ChapterFilm ci={3} />;
export const Chapter4 = () => <ChapterFilm ci={4} />;
export const Chapter5 = () => <ChapterFilm ci={5} />;
export const Chapter6 = () => <ChapterFilm ci={6} />;
