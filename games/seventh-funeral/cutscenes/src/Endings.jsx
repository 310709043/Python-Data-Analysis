// 表結局「第七根釘」＋倒帶「第八次葬禮」、真結局「換你喊她」。分鏡見 story/06-cutscenes.md 的 B、C、D 段。
import React from 'react';
import {AbsoluteFill, Audio, Sequence, Freeze, staticFile, useCurrentFrame, random} from 'remotion';
import {Still, Sprite, Joss, Fog, Flicker, Vignette, Grain, Bars, Caption, FadeBlack, SERIF, lin, Px, P, Rows, Glitch} from './kit';
import {t, big, subTitle, LATIN} from './i18n';
import {A8} from './Opening';
import priestData from '../public/taoist-priest.json';
import motherData from '../public/mother.json';
import ashengData from '../public/a-sheng.json';

const S = (sec) => Math.round(sec * 30);
export const SURFACE_FRAMES = S(64);
export const TRUE_FRAMES = S(68);

// ---------- 共用像素圖 ----------
export const SKIN = {h: '#d6cdbd', s: '#a59d92', d: '#6f6a63', r: '#7a1416', w: '#f2eee3', a: '#d8d2c1'};
const LIMP_HAND = [
  'rrrrrrrr........................',
  'rrrrrrrrrsshhhhhhh..............',
  'rrrrrrrrrshhhhhhhhhhhhhhh.......',
  'rrrrrrrrrshhhhhhhhhhhhhhhhhh....',
  'rrrrrrrrrshhhhhhhhhhhhshhhhhhs..',
  'rrrrrrrrrsshhhhhhhhhhhhhhhsssd..',
  'rrrrrrrrr.sshhhhhhhssssddd......',
  'rrrrrrrr....ssdddddd............',
];
export const OLD_HAND = [
  'yyyyyyyyyyyyyy', 'yyyyyyyyyyyyyy', 'rrrrrrrrrrrrrr',
  '..KkkkkkkkkkK.', '..Kkkkkkkkkkkk', '..Kkkkkkkkkkkk',
  '..k.k.kk.kk.k.', '..k.k.kk.kk.k.', '..k.k..k..k.k.', '..o.o..o..o.o.',
];
export const OLD_PAL = {y: '#d39b3a', r: '#c4483f', k: '#8c5a4a', K: '#c98a6b', o: '#3e2a22'};
const PALM = [
  '..h..h..h..h.......', '.hh.hh.hh.hh.......', '.hhhhhhhhhhhh......', 'hhhhhhhhhhhhhh.....',
  'hhhhhsssssshhhhwwww', 'hhhhhhhhhhhhhhhwwww', '.hhhhhhhhhhhhhwwwww', '..ssssssssssssswwww',
];
const FIST = [
  '....hhhhhhh.....', '...hhhhhhhhh....', '..hhshhshhshh...', '..hhhhhhhhhhhwww',
  '..shhhhhhhhhhwww', '...sssssssssswww', '....ddddddd.....',
];
const Nail = ({x, y, len = 9}) => (<><P x={x} y={y + 1} w={2} h={len} c="#5f6579" /><P x={x} y={y + 1} w={1} h={len} c="#93a0b0" /><P x={x - 1} y={y} w={4} h={1} c="#443a50" /></>);

// ---------- B1 廚房：灶火、燒焦的紅紙 ----------
export const B1 = () => {
  const f = useCurrentFrame();
  const ember = .6 + .25 * Math.sin(f * .5) + .15 * random(`e${Math.floor(f / 2)}`);
  const scraps = Array.from({length: 16}).map((_, i) => {
    const x = 14 + Math.floor(random(`sx${i}`) * 92), y = 66 + Math.floor(random(`sy${i}`) * 20), w = 2 + Math.floor(random(`sw${i}`) * 3);
    const lift = random(`sl${i}`) < .3 ? Math.round(Math.sin(f / 9 + i) * 1) : 0;
    return <g key={i}><P x={x} y={y + lift} w={w} h={1} c={i % 3 ? '#5e0f12' : '#9a1a1c'} /><P x={x + w} y={y + lift} c="#120808" /></g>;
  });
  const smoke = Array.from({length: 8}).map((_, i) => { const t = (f + i * 22) % 180; return <P key={i} x={Math.round(120 + Math.sin(t / 15 + i) * 3 + t * .05)} y={Math.round(46 - t * .25)} c="#6e685c" o={Math.max(0, .5 - t / 360)} />; });
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px style={{transform: `scale(${lin(f, 0, 180, 1.0, 1.07)})`, transformOrigin: '50% 90%'}}>
        <rect width="160" height="62" fill="#140c0c" /><rect y="62" width="160" height="28" fill="#1c1411" />
        {[66, 71, 77, 84].map((y) => <P key={y} x={0} y={y} w={160} h={1} c="#120c0a" />)}
        {/* 灶 */}
        <P x={96} y={34} w={56} h={28} c="#3e2a22" /><P x={96} y={34} w={56} h={2} c="#6b4532" />
        {[40, 46, 52, 58].map((y, i) => <P key={y} x={96 + (i % 2) * 6} y={y} w={56 - (i % 2) * 6} h={1} c="#2a1c16" />)}
        <P x={112} y={48} w={20} h={12} c="#1a0808" />
        <P x={113} y={52} w={18} h={8} c="#8c2a1c" o={ember} /><P x={116} y={55} w={12} h={5} c="#f0604a" o={ember} /><P x={119} y={57} w={6} h={3} c="#f3d27a" o={ember * .9} />
        <rect x="80" y="60" width="70" height="30" fill="#ff7a2a" opacity={ember * .12} />
        {scraps}{smoke}
      </Px>
      <Flicker amount={.15} x="72%" y="62%" />
      <FadeBlack inF={45} dur={180} />
    </AbsoluteFill>
  );
};

// ---------- B2 鬆開的手，針掉下來，黑線拉得很長 ----------
const B2 = () => {
  const f = useCurrentFrame();
  const slip = lin(f, 60, 76, 0, 1, (t) => t * t);
  const nx = 57 + slip * 7, ny = 45 + slip * 4;
  const thread = [];
  for (let i = 0; i < 90; i++) { const x = Math.round(nx + 8 + i); if (x > 160) break; thread.push(<P key={i} x={x} y={Math.round(ny + Math.sin(i / 9) * 3 + i * .08)} c="#0f0d12" />); }
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px style={{transform: 'scale(1.5)', transformOrigin: '30% 50%'}}>
        <rect width="160" height="90" fill="#22180f" />
        {[18, 33, 49, 64, 80].map((y) => <P key={y} x={0} y={y} w={160} h={1} c="#120c0a" />)}
        <Rows rows={LIMP_HAND} x={26} y={40} pal={SKIN} />
        {thread}
        <P x={Math.round(nx)} y={Math.round(ny)} w={8} h={1} c="#d2dae3" /><P x={Math.round(nx) + 7} y={Math.round(ny)} c="#5f6579" />
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 35% 45%, rgba(255,170,90,.12), rgba(0,0,0,.85) 70%)'}} />
    </AbsoluteFill>
  );
};

// 特寫背景（靈堂截圖放大、模糊、壓暗）
const Bg = ({src = 'hall_wide.jpg', cx, cy, b = .3, dur = 180}) => (
  <Still src={src} dur={dur} from={{s: 2.6, x: cx, y: cy}} to={{s: 2.72, x: cx, y: cy}} filter={`blur(10px) brightness(${b}) saturate(.8)`} />
);

// ---------- B3 道士從黑暗裡滑出來，看不到腳 ----------
const B3 = () => {
  const f = useCurrentFrame(); const sc = 15;
  const x = lin(f, 0, 130, -300, 960 - 24 * sc - 60), o = lin(f, 0, 70, 0, 1);
  return (
    <AbsoluteFill>
      <Bg cx={20} cy={-10} b={.22} />
      <Sprite sheet="taoist-priest.png" data={priestData} anim="idle" scale={sc} x={x} y={1080 - 131 - 45 * sc + 10}
        style={{opacity: o, WebkitMaskImage: 'linear-gradient(to bottom, #000 72%, transparent 88%)', maskImage: 'linear-gradient(to bottom, #000 72%, transparent 88%)'}} />
      <Vignette k={.9} />
    </AbsoluteFill>
  );
};

// ---------- B4 老人的手把釘子放進年輕人的手心 ----------
const B4 = () => {
  const f = useCurrentFrame();
  const hy = f < 100 ? lin(f, 0, 60, -14, 22) : lin(f, 100, 150, 22, -14);
  const drop = lin(f, 72, 84, 0, 1, (t) => t * t);
  const nailY = f < 72 ? hy + 9 : 31 + drop * 20, nailX = f < 72 ? 66 : 66 + drop * 6;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px style={{transform: 'scale(1.4)', transformOrigin: '45% 55%'}}>
        <rect width="160" height="90" fill="#0f0a09" />
        <Rows rows={PALM} x={66} y={60} pal={SKIN} />
        <Nail x={Math.round(nailX)} y={Math.round(nailY)} />
        <Rows rows={OLD_HAND} x={58} y={Math.round(hy) - 2} pal={OLD_PAL} />
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 45% 55%, rgba(255,160,80,.15), rgba(0,0,0,.88) 65%)'}} />
    </AbsoluteFill>
  );
};

// ---------- 敲釘（一下） ----------
const OneNail = ({hit, tint = '#ff9a40', after = 999}) => {
  const f = useCurrentFrame(); const since = f - hit; const top = since >= 0 ? 38 : 28;
  let my = -30; if (f >= hit - 18 && f < hit) my = f < hit - 5 ? lin(f, hit - 18, hit - 5, -30, top - 34) : lin(f, hit - 5, hit, top - 34, top - 12, (t) => t * t);
  if (since >= 0 && since < 10) my = lin(since, 0, 10, top - 12, -30);
  const shake = since >= 0 && since < 7 ? [Math.round((random(`x${f}`) - .5) * 4), Math.round((random(`y${f}`) - .5) * 2)] : [0, 0];
  if (f >= after) return <AbsoluteFill style={{background: '#000'}} />;
  const planks = []; for (let r = 0; r < 6; r++) { const y = 48 + r * 7; planks.push(<P key={`p${r}`} x={0} y={y} w={160} h={7} c={r % 2 ? '#3a2a1e' : '#45321f'} />, <P key={`s${r}`} x={0} y={y + 6} w={160} h={1} c="#1c120a" />); }
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px shake={shake}>
        <rect width="160" height="48" fill="#050304" />{planks}
        <rect x="0" y="48" width="160" height="42" fill={tint} opacity={.12} />
        <Nail x={79} y={top} len={Math.max(0, 47 - top)} />
        <P x={70} y={Math.round(my)} w={22} h={11} c="#6b4532" /><P x={70} y={Math.round(my)} w={22} h={2} c="#8c5a4a" /><P x={90} y={Math.round(my) + 3} w={40} h={4} c="#3e2a22" />
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 60%, rgba(0,0,0,0) 30%, rgba(0,0,0,.85) 85%)'}} />
    </AbsoluteFill>
  );
};

// ---------- B7 隔天早上：阿生活過來了，走路像老人 ----------
const B7 = () => {
  const f = useCurrentFrame(); const sc = 4.2;
  const x = lin(f, 0, 240, 1300, 760, (t) => t);
  return (
    <AbsoluteFill>
      <Still src="hall_empty.jpg" dur={240} from={{s: 1.5, x: 0, y: -4}} to={{s: 1.58, x: -1, y: -4}} filter="saturate(.35) brightness(1.05) contrast(.9)" />
      <AbsoluteFill style={{background: 'rgba(190,210,225,.22)', mixBlendMode: 'screen'}} />
      <div style={{position: 'absolute', left: x, top: 915 - 44 * sc, transform: 'rotate(-10deg)', transformOrigin: '50% 95%', filter: 'brightness(.95) saturate(.6)'}}>
        <Sprite sheet="a-sheng.png" data={ashengData} anim="walk" speed={.45} scale={sc} x={0} y={0} flip />
      </div>
      <Fog opacity={.45} tint="230,235,240" />
      <FadeBlack inF={20} dur={240} />
    </AbsoluteFill>
  );
};

// ---------- B8 角落的壽衣，血沿著黑線滲進去，自己縫完最後一針 ----------
const B8 = () => {
  const f = useCurrentFrame();
  const path = []; for (let i = 0; i < 70; i++) path.push([i, Math.round(70 + Math.sin(i / 8) * 2 - i * .05)]);
  const p = lin(f, 20, 120, 0, 1, (t) => t);
  const stitch = lin(f, 120, 210, 0, 1, (t) => t);
  const cloth = [
    '......aaaaaaaaaaaaaaaa......', '...wwwwwwwwwwwwwwwwwwwwww...', '..wwwwwwwwwaawwwwwwwwwwwwa..', '.wwwwwwwwwwaawwwwwwwwwwwwwa.',
    'wwwwwwwwwwwaawwwwwwwwwwwwwwa', 'wwwwwwwwwwwaawwwwwwwwwwwwwwa', 'awwwwwwwwwwaawwwwwwwwwwwwwaa', '.aaaaaaaaaaaaaaaaaaaaaaaaaa.',
  ];
  const stitches = []; const sx0 = 72, sy = 72;
  for (let i = 0; i < 13; i++) if (i / 13 < stitch) stitches.push(<P key={i} x={sx0 + i * 2} y={sy + (i % 2)} c="#d0302a" />);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px style={{transform: `scale(${lin(f, 0, 240, 1.25, 1.4)})`, transformOrigin: '55% 78%'}}>
        <polygon points="0,0 80,10 80,60 0,62" fill="#140e10" /><polygon points="80,10 160,0 160,62 80,60" fill="#1a1214" />
        <polygon points="0,62 80,60 160,62 160,90 0,90" fill="#1e1613" />
        <P x={80} y={10} w={1} h={50} c="#0a0607" />
        {path.map(([x, y], i) => <P key={i} x={x} y={y} c={i / 70 < p ? '#9a1a1c' : '#0f0d12'} />)}
        <Rows rows={cloth} x={70} y={66} pal={{w: '#f2eee3', a: '#a9a291'}} />
        {stitches}
        {p >= 1 && <rect x="70" y="70" width={Math.round(stitch * 26)} height="2" fill="#9a1a1c" opacity=".35" />}
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 55% 75%, rgba(255,140,80,.08), rgba(0,0,0,.85) 60%)'}} />
    </AbsoluteFill>
  );
};

// 表結局的 B 段（倒帶時也會用到）
const B_SHOTS = [
  [B1, 0, 6], [B2, 6, 11], [B3, 11, 17], [B4, 17, 23], [() => <OneNail hit={S(25.5) - S(23)} />, 23, 29], [() => <AbsoluteFill style={{background: '#000'}} />, 29, 33], [B7, 33, 41], [B8, 41, 49],
];
const BPart = () => (<>{B_SHOTS.map(([C, a, b], i) => <Sequence key={i} from={S(a)} durationInFrames={S(b) - S(a)}><C /></Sequence>)}</>);

// ---------- C1 倒帶 ----------
const C1 = () => {
  const f = useCurrentFrame(); const at = Math.max(0, S(48.8) - Math.round(f * 12.2));
  return (
    <AbsoluteFill style={{transform: `translateX(${(random(`c${f}`) - .5) * 30}px)`}}>
      <Freeze frame={at}><BPart /></Freeze>
      <AbsoluteFill style={{background: 'rgba(40,0,0,.25)', mixBlendMode: 'multiply'}} />
      <Glitch strength={1.2} />
    </AbsoluteFill>
  );
};

// ---------- C3 第八次葬禮 ----------
const C3 = () => {
  const f = useCurrentFrame();
  const o1 = lin(f, 10, 40, 0, 1), o2 = lin(f, 70, 95, 0, 1), out = lin(f, 160, 180, 1, 0);
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF, color: '#efe8d8'}}>
      <div style={{position: 'absolute', top: 360, ...big(120, .25), fontWeight: 900, opacity: o1 * out, textShadow: '0 0 40px rgba(180,30,20,.5)'}}>{t('第八次葬禮')}</div>
      <div style={{position: 'absolute', top: 560, fontSize: 40, letterSpacing: LATIN ? '.04em' : '.2em', opacity: o2 * out, color: '#cfc4ad'}}>{t('你又醒了。棺材蓋是開著的。')}</div>
    </AbsoluteFill>
  );
};

export const SurfaceEnding = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile('surface.wav')} />
    <BPart />
    <Sequence from={S(49)} durationInFrames={S(53) - S(49)}><C1 /></Sequence>
    <Sequence from={S(53)} durationInFrames={S(58) - S(53)}><A8 /></Sequence>
    <Sequence from={S(58)} durationInFrames={S(64) - S(58)}><C3 /></Sequence>
    <Grain amount={.08} />
    <Bars />
    <Caption text="辛苦了。" from={S(13.5)} to={S(16.6)} />
    <Caption text="第七根，要由親生的人來釘。你是她生的。" from={S(17.8)} to={S(22.6)} />
    <Caption text="阿生——" from={S(26.3)} to={S(28.7)} size={36} />
    <Caption text="你終於睡著了。" from={S(29.6)} to={S(32.8)} />
    <Caption text="隔天早上，陳家的阿生活過來了。" from={S(34)} to={S(37.4)} />
    <Caption text="他走路的樣子，有點像老人。" from={S(37.7)} to={S(40.8)} />
    <Caption text="第八件壽衣，是倒著縫的。" from={S(45.3)} to={S(48.8)} />
  </AbsoluteFill>
);

// =================== 真結局 ===================

// D2 娘：一半是她，一半是他（疊一層偏黃的影子）
const D2 = () => {
  const f = useCurrentFrame(); const sc = 16;
  const ghost = .25 + .25 * Math.abs(Math.sin(f * .21)) + (random(`g${Math.floor(f / 3)}`) < .2 ? .3 : 0);
  const pos = {x: 960 - 22 * sc - 30, y: 1080 - 131 - 30 - 46 * sc};
  return (
    <AbsoluteFill>
      <Bg src="hall_green.jpg" cx={25} cy={-18} b={.3} />
      <Sprite sheet="mother.png" data={motherData} anim="idle" speed={1.6} scale={sc} {...pos} />
      <Sprite sheet="mother.png" data={motherData} anim="idle" speed={1.6} scale={sc} x={pos.x + 10} y={pos.y - 4}
        style={{opacity: ghost, filter: 'sepia(1) saturate(4) hue-rotate(5deg) brightness(.9)', mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 45% 70%, rgba(110,255,170,.18), rgba(0,0,0,0) 55%)', mixBlendMode: 'screen'}} />
      <Vignette k={.85} />
    </AbsoluteFill>
  );
};

// D3 發抖的手，握著第七根釘
const D3 = () => {
  const f = useCurrentFrame(); const j = Math.floor(f / 2);
  const dx = Math.round((random(`tx${j}`) - .5) * 2), dy = Math.round((random(`ty${j}`) - .5) * 1.6);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px style={{transform: `scale(${lin(f, 0, 150, 1, 1.1)})`}}>
        <rect width="160" height="90" fill="#06100b" />
        <Nail x={70 + dx} y={30 + dy} len={22} />
        <Rows rows={FIST} x={62 + dx} y={38 + dy} pal={SKIN} />
      </Px>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 48% 50%, rgba(110,255,170,.16), rgba(0,0,0,.9) 60%)'}} />
    </AbsoluteFill>
  );
};

// D4 舉起的槌子，落下之前切黑
const D4 = () => {
  const f = useCurrentFrame(); const fall = S(20.5) - S(17);
  if (f >= fall) return <AbsoluteFill style={{background: '#000'}} />;
  const y = f < fall - 8 ? lin(f, 0, fall - 8, 22, 12) : lin(f, fall - 8, fall, 12, 40, (t) => t * t);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px>
        {Array.from({length: 9}).map((_, i) => <rect key={i} x="0" y={i * 10} width="160" height="10" fill="#4fd08a" opacity={.05 + i * .035} />)}
        <P x={74} y={Math.round(y) + 10} w={5} h={70} c="#030504" />
        <P x={62} y={Math.round(y)} w={30} h={12} c="#030504" />
      </Px>
      <Vignette k={.8} />
    </AbsoluteFill>
  );
};

// D5 天亮：送葬隊伍，阿生走在最前面
const Dawn = ({src, children, dur}) => (
  <AbsoluteFill>
    <Still src={src} dur={dur} from={{s: 1.06, x: 0, y: 0}} to={{s: 1.14, x: 0, y: -1}} filter="brightness(1.3) saturate(.75) sepia(.3) contrast(.95)" />
    <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(255,210,150,.35), rgba(255,200,140,0) 55%)', mixBlendMode: 'screen'}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(115deg, rgba(255,230,180,0) 0px, rgba(255,230,180,0) 120px, rgba(255,230,180,.07) 160px, rgba(255,230,180,0) 220px)', mixBlendMode: 'screen'}} />
    {children}
    <Fog opacity={.3} tint="255,240,220" />
  </AbsoluteFill>
);
const D5 = () => {
  const f = useCurrentFrame(); const sc = 6;
  return (
    <Dawn src="road_low.jpg" dur={210}>
      <Sprite sheet="a-sheng.png" data={ashengData} anim="walk" scale={sc} x={lin(f, 0, 210, 300, 860, (t) => t)} y={930 - 44 * sc} />
      <Joss count={10} seed="d5" speed={.3} opacity={.6} />
      <FadeBlack inF={30} dur={210} />
    </Dawn>
  );
};
const D6 = () => (
  <Dawn src="road_wide.jpg" dur={180}>
    <Joss count={60} seed="d6" rise speed={.8} />
  </Dawn>
);

// D7～D9 渡口：黑水河、霧、小船
const River = ({boatX, boatO = 1, man = false, fogK = 0}) => {
  const f = useCurrentFrame();
  const sky = ['#121c22', '#1c2a33', '#2a3e48', '#3e5660', '#5a747a', '#7f9894', '#a9bab0'];
  const shimmer = Array.from({length: 26}).map((_, i) => { const y = 42 + Math.floor(random(`ry${i}`) * 46); const x = ((Math.floor(random(`rx${i}`) * 160) + f * (.15 + y / 300)) % 170) - 10; return <P key={i} x={Math.round(x)} y={y} w={3 + Math.floor(random(`rw${i}`) * 6)} h={1} c="#3a5a60" o={.6} />; });
  const bx = Math.round(boatX);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Px>
        {sky.map((c, i) => <rect key={i} x="0" y={i * 5.5} width="160" height="6" fill={c} />)}
        <polygon points="0,36 18,30 30,33 46,27 62,32 80,29 98,33 118,28 136,32 160,30 160,40 0,40" fill="#24343a" />
        <rect y="40" width="160" height="50" fill="#0b1114" />
        {shimmer}
        <g opacity={boatO}>
          <P x={bx - 13} y={56} w={26} h={3} c="#3e2a22" /><P x={bx - 11} y={59} w={22} h={1} c="#2a1c16" /><P x={bx - 13} y={56} w={26} h={1} c="#6b4532" />
          <P x={bx + 9} y={44} w={1} h={12} c="#2a1c16" />
          {/* 娘（背影）與小孩 */}
          <P x={bx - 2} y={46} w={3} h={10} c="#f2eee3" /><P x={bx - 2} y={44} w={3} h={2} c="#2a2530" /><P x={bx + 1} y={47} w={1} h={5} c="#d8d2c1" />
          <P x={bx + 3} y={51} w={2} h={5} c="#d8d2c1" /><P x={bx + 3} y={50} w={2} h={1} c="#2a2530" /><P x={bx + 1} y={52} w={2} h={1} c="#d8d2c1" />
          <rect x={bx - 13} y={60} width="26" height="2" fill="#a9bab0" opacity=".15" />
        </g>
        <defs><filter id="mist" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" /></filter></defs>
        <g filter="url(#mist)">
          {[47, 53, 60].map((y, i) => <ellipse key={y} cx={((f * (.25 + i * .12) + i * 55) % 240) - 40} cy={y} rx="40" ry="2.5" fill="#cfd8d0" opacity={.18 + fogK * .25} />)}
          {fogK > 0 && <rect x="-10" y="36" width="180" height="32" fill="#cfd8d0" opacity={fogK * .55} />}
        </g>
        {man && <g>
          <rect x="0" y="74" width="70" height="16" fill="#06080a" />
          <P x={22} y={50} w={11} h={26} c="#0a0c0e" /><P x={23} y={43} w={9} h={8} c="#0a0c0e" /><P x={20} y={52} w={2} h={12} c="#0a0c0e" />
          <P x={33} y={50} w={3} h={3} c="#0a0c0e" /><P x={35} y={46} w={3} h={5} c="#0a0c0e" />
          <P x={23} y={43} w={1} h={8} c="#4a646a" /><P x={22} y={51} w={1} h={24} c="#3e5660" /><P x={32} y={44} w={1} h={6} c="#3e5660" />
        </g>}
      </Px>
      <Vignette k={.7} />
    </AbsoluteFill>
  );
};
const D7 = () => { const f = useCurrentFrame(); return <><River boatX={lin(f, 0, 240, 84, 92, (t) => t)} /><FadeBlack inF={30} dur={240} /></>; };
const D8 = () => { const f = useCurrentFrame(); return <River boatX={lin(f, 0, 150, 92, 96, (t) => t)} man />; };
const D9 = () => { const f = useCurrentFrame(); return <><River boatX={lin(f, 0, 210, 96, 140)} boatO={lin(f, 90, 200, 1, 0)} fogK={lin(f, 0, 210, 0, 1)} /><FadeBlack outF={40} dur={210} /></>; };

const D10 = () => {
  const f = useCurrentFrame();
  const o1 = Math.min(lin(f, 20, 50, 0, 1), lin(f, 140, 160, 1, 0)), o2 = Math.min(lin(f, 165, 190, 0, 1), lin(f, 220, 240, 1, 0));
  return (
    <AbsoluteFill style={{background: '#000', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF, color: '#efe8d8'}}>
      <div style={{position: 'absolute', fontSize: 72, letterSpacing: LATIN ? '.08em' : '.4em', opacity: o1}}>{t('她守住了。')}</div>
      <div style={{position: 'absolute', textAlign: 'center', opacity: o2}}>
        <div style={{...big(96, .22), fontWeight: 900}}>{t('第七次葬禮')}</div>
        <div style={{marginTop: 22, fontSize: 32, letterSpacing: LATIN ? '.12em' : '.6em', color: '#b3a68c'}}>{t('真結局　換你喊她')}</div>
      </div>
    </AbsoluteFill>
  );
};

const D_SHOTS = [
  [() => <AbsoluteFill><Still src="hall_green.jpg" dur={180} from={{s: 1.04, x: -2, y: 0}} to={{s: 1.1, x: 2, y: 1}} filter="brightness(.9)" /><Flicker amount={.18} color="120,255,170" y="40%" /><Fog opacity={.3} tint="140,230,180" /><FadeBlack inF={30} dur={180} /></AbsoluteFill>, 0, 6],
  [D2, 6, 12], [D3, 12, 17], [D4, 17, 27], [D5, 27, 34], [D6, 34, 40], [D7, 40, 48], [D8, 48, 53], [D9, 53, 60], [D10, 60, 68],
];

export const TrueEnding = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Audio src={staticFile('true.wav')} />
    {D_SHOTS.map(([C, a, b], i) => <Sequence key={i} from={S(a)} durationInFrames={S(b) - S(a)}><C /></Sequence>)}
    <Grain amount={.08} />
    <Bars />
    <Caption text="阿生，釘。" from={S(8)} to={S(11.6)} />
    <Caption text="規矩是，第七根要由親生的人來釘。" from={S(21.5)} to={S(24.3)} />
    <Caption text="你是她生的。" from={S(24.5)} to={S(26.8)} />
    <Caption text="出殯那天，走在棺材前面的人是你。" from={S(28)} to={S(31)} />
    <Caption text="阿財牽著你的衣角，他的腳上穿著自己的鞋。" from={S(31.2)} to={S(33.9)} />
    <Caption text="有一個哭聲跟了你們一路，很大聲，很好聽。" from={S(35)} to={S(39.6)} />
    <Caption text="到了渡口，你看見娘站在船上，牽著一個很小的孩子。" from={S(41.5)} to={S(46.5)} />
    <Caption text="娘——" from={S(49.6)} to={S(52.6)} size={44} />
    <Caption text="她沒有回頭。她沒有應你。" from={S(54.5)} to={S(58.8)} />
  </AbsoluteFill>
);
