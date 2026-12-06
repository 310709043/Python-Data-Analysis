// 第七次葬禮 開場「頭七」約 55 秒。分鏡見 story/06-cutscenes.md 的 A 段。
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, random} from 'remotion';
import {Still, Sprite, Joss, Fog, Flicker, Vignette, Grain, Bars, Caption, FadeBlack, SERIF, lin} from './kit';
import {t, big, subTitle, LATIN} from './i18n';
import motherData from '../public/mother.json';
import priestData from '../public/taoist-priest.json';

export const OPENING_FRAMES = 1650;
const S = (sec) => Math.round(sec * 30);

// ---------- A1 送葬路遠景 ----------
const A1 = () => (
  <AbsoluteFill>
    <Still src="road_wide.jpg" dur={180} from={{s: 1.02, x: 0, y: 1}} to={{s: 1.14, x: 0, y: 3}} filter="brightness(.8) saturate(.9)" />
    <Fog opacity={.45} />
    <Joss count={14} seed="a1" speed={.4} opacity={.7} />
    <Flicker amount={.1} y="40%" />
    <FadeBlack inF={50} dur={180} />
  </AbsoluteFill>
);

// ---------- A2 低角度往牌坊推，紙錢被風吹起 ----------
const A2 = () => (
  <AbsoluteFill>
    <Still src="road_low.jpg" dur={180} from={{s: 1.05, x: 0, y: 0}} to={{s: 1.2, x: 0, y: -1}} filter="brightness(.85)" />
    <Joss count={46} seed="a2" rise speed={1} />
    <Fog opacity={.3} />
    <Flicker amount={.12} y="35%" />
  </AbsoluteFill>
);

// ---------- A3 靈堂全景（木魚） ----------
const A3 = () => (
  <AbsoluteFill>
    <Still src="hall_wide.jpg" dur={150} from={{s: 1.14, x: -2, y: 0}} to={{s: 1.18, x: 2, y: 1}} filter="brightness(.85)" />
    <Flicker amount={.18} y="70%" x="30%" />
    <Joss count={10} seed="a3" speed={.25} opacity={.5} />
    <FadeBlack inF={12} dur={150} />
  </AbsoluteFill>
);

// ---------- A4 棺材與金童玉女，最後 0.55 秒跳到紅眼版本 ----------
const A4 = () => {
  const f = useCurrentFrame(); const cut = 163;
  if (f >= cut) {
    const k = f - cut; const sh = k < 8 ? (random(`s${f}`) - .5) * 24 : 0;
    return (
      <AbsoluteFill style={{transform: `translate(${sh}px, ${sh * .6}px)`}}>
        <Still src="hall_coffin_f5.jpg" dur={20} from={{s: 1.16, x: -1, y: 0}} to={{s: 1.2, x: -1, y: 0}} filter="brightness(.9) contrast(1.25) saturate(1.2)" />
        <AbsoluteFill style={{background: 'rgba(120,0,0,.28)', mixBlendMode: 'multiply'}} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <Still src="hall_coffin.jpg" dur={cut} from={{s: 1.12, x: 3, y: 0}} to={{s: 1.16, x: -2, y: 0}} filter="brightness(.85)" />
      <Flicker amount={.2} y="45%" x="55%" />
    </AbsoluteFill>
  );
};

// 角色特寫的背景：靈堂截圖放大、模糊、壓暗，加一盞蠟燭的光
const CloseBg = ({cx, cy, from = 'bottom'}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Still src="hall_wide.jpg" dur={180} from={{s: 2.6, x: cx, y: cy}} to={{s: 2.75, x: cx, y: cy}} filter="blur(10px) brightness(.35) saturate(.8)" />
      <AbsoluteFill style={{background: from === 'bottom'
        ? 'radial-gradient(ellipse at 50% 100%, rgba(255,150,60,.28), rgba(0,0,0,0) 55%)'
        : 'radial-gradient(ellipse at 30% 60%, rgba(255,160,70,.22), rgba(0,0,0,0) 50%)', opacity: .8 + .2 * Math.sin(f * .8)}} />
    </AbsoluteFill>
  );
};

// ---------- A5 娘：跪著掩面啜泣 ----------
const A5 = () => {
  const f = useCurrentFrame(); const sc = lin(f, 0, 180, 15.5, 16.5);
  return (
    <AbsoluteFill>
      <CloseBg cx={25} cy={-18} from="side" />
      <Sprite sheet="mother.png" data={motherData} anim="idle" scale={sc} x={960 - 22 * sc - 30} y={1080 - 131 - 30 - 46 * sc} />
      <Flicker amount={.22} x="40%" y="65%" />
      <FadeBlack inF={10} dur={180} />
    </AbsoluteFill>
  );
};

// ---------- A6 道士：舉鈴，第 2.8 秒高舉搖鈴 ----------
const A6 = () => {
  const f = useCurrentFrame(); const sc = lin(f, 0, 150, 15, 15.8); const ringAt = S(31.8) - S(29);
  const ringing = f >= ringAt && f < ringAt + 21;
  return (
    <AbsoluteFill>
      <CloseBg cx={44} cy={-14} from="bottom" />
      <Sprite sheet="taoist-priest.png" data={priestData} anim={ringing ? 'ring' : 'idle'} loop={!ringing}
        startMs={ringing ? ringAt / 30 * 1000 : 0} scale={sc} x={960 - 24 * sc - 110} y={1080 - 131 - 30 - 45 * sc} />
      <AbsoluteFill style={{background: 'linear-gradient(to top, rgba(255,140,40,.18), rgba(0,0,0,0) 45%)', mixBlendMode: 'screen'}} />
      <Vignette k={.85} />
    </AbsoluteFill>
  );
};

// ---------- 像素畫面工具：160×90 的虛擬像素，放大 12 倍 ----------
const Px = ({children, shake = [0, 0]}) => (
  <svg width={1920} height={1080} viewBox="0 0 160 90" shapeRendering="crispEdges" style={{position: 'absolute', transform: `translate(${shake[0] * 12}px, ${shake[1] * 12}px)`}}>{children}</svg>
);
const P = ({x, y, w = 1, h = 1, c, o = 1}) => <rect x={x} y={y} width={w} height={h} fill={c} opacity={o} />;

// ---------- A7 釘鎮魂釘：三下 ----------
const HITS = [S(35.0) - S(34), S(36.4) - S(34), S(37.8) - S(34)];
const A7 = () => {
  const f = useCurrentFrame();
  const done = HITS.filter((h) => f >= h).length;
  const sinceHit = done ? f - HITS[done - 1] : 99;
  const nailTop = 14 + done * 9 + (sinceHit < 2 ? -2 + sinceHit : 0) * 0;
  const next = HITS[done];
  // 槌子：下一下之前 14 格舉起、最後 4 格落下
  let malletY = -30;
  if (next !== undefined && f >= next - 16) malletY = f < next - 4 ? lin(f, next - 16, next - 4, -30, nailTop - 34) : lin(f, next - 4, next, nailTop - 34, nailTop - 12, (t) => t * t);
  if (sinceHit < 8 && done) malletY = lin(sinceHit, 0, 8, nailTop - 12, -30);
  const shake = sinceHit < 6 ? [Math.round((random(`x${f}`) - .5) * (done === 3 ? 4 : 2)), Math.round((random(`y${f}`) - .5) * 2)] : [0, 0];
  const light = .55 + .12 * Math.sin(f * .7) + .06 * random(`l${Math.floor(f / 3)}`);
  if (f >= HITS[2] + 7) return <AbsoluteFill style={{background: '#000'}} />; // 第三下之後：全黑、全靜音
  const planks = [];
  for (let r = 0; r < 6; r++) {
    const y = 48 + r * 7; planks.push(<P key={`p${r}`} x={0} y={y} w={160} h={7} c={r % 2 ? '#3e0e0c' : '#4a130f'} />, <P key={`s${r}`} x={0} y={y + 6} w={160} h={1} c="#1c0606" />);
    for (let k = 0; k < 10; k++) planks.push(<P key={`g${r}-${k}`} x={Math.floor(random(`gx${r}${k}`) * 156)} y={y + 1 + Math.floor(random(`gy${r}${k}`) * 4)} w={2 + Math.floor(random(`gw${r}${k}`) * 6)} h={1} c="#2a0907" />);
  }
  const dust = [];
  if (done && sinceHit < 22) for (let i = 0; i < 12; i++) {
    const a = random(`da${done}${i}`) * Math.PI, sp = .6 + random(`ds${done}${i}`) * 1.4;
    dust.push(<P key={`d${i}`} x={Math.round(80 + Math.cos(a) * sp * sinceHit * 1.2)} y={Math.round(47 - Math.sin(a) * sp * sinceHit + sinceHit * sinceHit * .03)} c="#a8987a" o={1 - sinceHit / 22} />);
  }
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px shake={shake}>
        <rect width="160" height="48" fill="#050304" />
        {planks}
        <rect x="0" y="48" width="160" height="42" fill="#ff9a40" opacity={light * .18} />
        <rect x="0" y="48" width="50" height="42" fill="#ffb060" opacity={light * .12} />
        {/* 釘子 */}
        <P x={79} y={nailTop + 2} w={3} h={Math.max(0, 48 - nailTop - 2)} c="#5f6579" />
        <P x={79} y={nailTop + 2} w={1} h={Math.max(0, 48 - nailTop - 2)} c="#93a0b0" />
        <P x={75} y={nailTop} w={11} h={2} c="#443a50" />
        <P x={75} y={nailTop} w={11} h={1} c="#93a0b0" />
        {/* 槌子 */}
        <P x={70} y={Math.round(malletY)} w={22} h={11} c="#6b4532" />
        <P x={70} y={Math.round(malletY)} w={22} h={2} c="#8c5a4a" />
        <P x={90} y={Math.round(malletY) + 3} w={40} h={4} c="#3e2a22" />
        {dust}
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 60%, rgba(0,0,0,0) 30%, rgba(0,0,0,.85) 85%)'}} />
    </AbsoluteFill>
  );
};

// ---------- A8 棺材裡：一道燭光照在臉上，眼睛睜開 ----------
// 一道從棺材縫透進來的光，落在臉上：橫向的橢圓光斑，邊緣用交錯格點過渡
const BAND = (() => {
  const out = []; const cols = ['#3a2f2a', '#5e4a3e', '#8c7a6a', '#a59d92', '#bcb2a4'];
  for (let y = 35; y <= 52; y++) for (let x = 0; x < 160; x++) {
    const d = Math.hypot((x - 75) / 62, (y - 43.5) / 7.5); if (d > 1.05) continue;
    let lv = Math.max(0, Math.min(4, Math.floor((1.05 - d) * 6.2)));
    if (d > .85 && (x + y) % 2) continue; // 邊緣交錯
    if (lv < 4 && (x * 7 + y * 3) % 11 === 0) lv = Math.max(0, lv - 1); // 一點皮膚的斑駁
    out.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={cols[lv]} />);
  }
  return out;
})();
const EYE = ['......xxxxxxxxxx......', '...xxxxxxxxxxxxxxxx...', '.xxxxxxxxxxxxxxxxxxxx.', '.xxxxxxxxxxxxxxxxxxxx.', '...xxxxxxxxxxxxxxxx...', '......xxxxxxxxxx......'];
export const A8 = () => {
  const f = useCurrentFrame();
  const band = lin(f, 15, 60, 0, 1);
  const flick = .85 + .1 * Math.sin(f * .9) + .08 * random(`b${Math.floor(f / 3)}`);
  const open = lin(f, S(43.1) - S(40), S(43.6) - S(40), 0, 1);
  const lid = Math.round((1 - open) * 6);
  const ex = 64, ey = 41;
  const cells = [];
  EYE.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== 'x') return;
    let col;
    if (r < lid) col = '#a59d92'; // 眼皮
    else { const dx = c - 11, dy = r - 1.6; const d = Math.hypot(dx, dy * 1.2); col = d < 1.6 ? '#0f0d12' : d < 3.6 ? '#2a2530' : '#efe9da'; if (r === 1 && c === 12 && open > .8) col = '#f4f1e8'; }
    cells.push(<P key={`${r}-${c}`} x={ex + c} y={ey + r} c={col} />);
  }));
  const lash = lid > 0 && lid <= 6 ? [...EYE[Math.min(5, lid - 1 < 0 ? 0 : lid - 1)]].map((ch, c) => ch === 'x' ? <P key={`l${c}`} x={ex + c} y={ey + lid - 1} c="#1b161d" /> : null) : null;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px>
        <g opacity={band * flick}>
          {/* 從棺材縫透進來的一道光，照在臉上 */}
          {BAND}
          {/* 眼眶：上方的皺褶、下方的眼瞼線 */}
          {[...EYE[0]].map((ch, c) => ch === 'x' ? <P key={`u${c}`} x={ex + c} y={ey - 1} c="#3a2f2a" /> : null)}
          {[...EYE[5]].map((ch, c) => ch === 'x' ? <P key={`d${c}`} x={ex + c} y={ey + 6} c="#5e4a3e" /> : null)}
          <P x={ex + 1} y={ey + 2} c="#3a2f2a" /><P x={ex + 20} y={ey + 2} c="#3a2f2a" />
          {cells}
          {lash}
        </g>
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 47% 48%, rgba(0,0,0,0) 15%, rgba(0,0,0,.9) 60%)'}} />
    </AbsoluteFill>
  );
};

// ---------- A9 不要回應 → 標題 ----------
const A9 = () => {
  const f = useCurrentFrame(); const t0 = S(50) - S(46);
  const o1 = Math.min(lin(f, 15, 40, 0, 1), lin(f, 95, 115, 1, 0));
  const o2 = Math.min(lin(f, t0, t0 + 30, 0, 1), lin(f, 240, 270, 1, 0));
  const blur = lin(f, t0, t0 + 30, 8, 0);
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF, color: '#efe8d8'}}>
      <div style={{position: 'absolute', fontSize: 64, letterSpacing: LATIN ? '.08em' : '.4em', opacity: o1}}>{t('不要回應。')}</div>
      <div style={{position: 'absolute', textAlign: 'center', opacity: o2, filter: `blur(${blur}px)`}}>
        <div style={{...big(150, .22), fontWeight: 900, color: '#f2ead8', textShadow: '0 0 40px rgba(180,30,20,.55)'}}>{t('第七次葬禮')}</div>
        <div style={{marginTop: 26, fontSize: 30, letterSpacing: '.9em', color: '#b3a68c'}}>{subTitle()}</div>
      </div>
    </AbsoluteFill>
  );
};

const SHOTS = [
  [A1, 0, 6], [A2, 6, 12], [A3, 12, 17], [A4, 17, 23], [A5, 23, 29], [A6, 29, 34], [A7, 34, 40], [A8, 40, 46], [A9, 46, 55],
];

export const Opening = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile('opening.wav')} />
    {SHOTS.map(([C, a, b], i) => (
      <Sequence key={i} from={S(a)} durationInFrames={S(b) - S(a)}><C /></Sequence>
    ))}
    <Sequence from={0} durationInFrames={S(46)}><Vignette k={.6} /></Sequence>
    <Grain amount={.08} />
    <Bars />
    <Caption text="白坑村的規矩：死人要辦七次葬禮。" from={S(7)} to={S(11.7)} />
    <Caption text="釘七根鎮魂釘，才不會回來。" from={S(17.7)} to={S(22)} />
    <Caption text="阿生……" from={S(43.4)} to={S(46)} size={44} />
  </AbsoluteFill>
);
