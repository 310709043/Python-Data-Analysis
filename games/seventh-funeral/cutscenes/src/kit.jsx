// 共用元件：遊戲截圖推鏡、像素角色動畫、紙錢、霧、燭光、膠片顆粒、黑邊、字幕
import React from 'react';
import {AbsoluteFill, Img, interpolate, Easing, random, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {LANG, LATIN, t} from './i18n';

// 字型：思源宋體（Noto Serif TC），只含影片用到的字，放在 public/fonts（用 Google Fonts 的 text= 子集下載）
// 其他語言：serif400-<lang>.ttf（Noto Serif SC／JP／KR，英文用 Noto Serif），用 tools/fetch-fonts.mjs 下載
// 非繁中版本另外載入繁中子集當後備（標題底下那行「第七次葬禮」）
export const SERIF = LANG === 'zh-TW' ? 'SevenSerif' : 'SevenSerif, SevenSerifTC';
if (typeof document !== 'undefined') {
  const h = delayRender('font');
  const faces = [];
  for (const w of ['400', '900']) {
    faces.push(['SevenSerif', `fonts/serif${w}${LANG === 'zh-TW' ? '' : '-' + LANG}.ttf`, w]);
    if (LANG !== 'zh-TW') faces.push(['SevenSerifTC', `fonts/serif${w}.ttf`, w]);
  }
  Promise.all(faces.map(([fam, file, w]) => new FontFace(fam, `url(${staticFile(file)}) format('truetype')`, {weight: w}).load().then((ff) => document.fonts.add(ff))))
    .then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
}

export const BAR = 131; // 2.35:1 黑邊高度
export const ease = Easing.bezier(0.45, 0, 0.55, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
export const lin = (f, a, b, c, d, e = ease) => interpolate(f, [a, b], [c, d], {...clamp, easing: e});

// 一張遊戲截圖，從 from 推到 to（scale、x、y 以畫面百分比計）
export const Still = ({src, from, to, filter = '', dur}) => {
  const f = useCurrentFrame();
  const k = lin(f, 0, dur, 0, 1, Easing.linear);
  const s = from.s + (to.s - from.s) * k, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k;
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}%, ${y}%) scale(${s})`, filter}} />
    </AbsoluteFill>
  );
};

// 像素角色：讀 Pixelwright 輸出的 pixi JSON，照每格的毫秒數播放
export const Sprite = ({sheet, data, anim, scale, startMs = 0, x, y, flip = false, loop = true, offsetMs = 0, speed = 1, style = {}}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const fr = data.animations[anim].map((n) => data.frames[n]);
  const total = fr.reduce((a, b) => a + b.duration, 0);
  let t = Math.max(0, (f / fps * 1000 - startMs) * speed + offsetMs); t = loop ? t % total : Math.min(t, total - 1);
  let i = 0; while (i < fr.length - 1 && t >= fr[i].duration) { t -= fr[i].duration; i++; }
  const fw = fr[i].frame.w, fh = fr[i].frame.h, W = data.meta.size.w;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: fw * scale, height: fh * scale,
      backgroundImage: `url(${staticFile(sheet)})`, backgroundSize: `${W * scale}px ${fh * scale}px`,
      backgroundPosition: `${-fr[i].frame.x * scale}px 0px`, imageRendering: 'pixelated', transform: flip ? 'scaleX(-1)' : undefined, ...style}} />
  );
};

// 紙錢：方形像素紙片，往上飄或往下落
export const Joss = ({count = 40, seed = 'j', rise = false, speed = 1, opacity = 1}) => {
  const f = useCurrentFrame(); const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity}}>
      {Array.from({length: count}).map((_, i) => {
        const r = (k) => random(`${seed}-${i}-${k}`);
        const sz = 8 + r('s') * 14, sp = (40 + r('v') * 90) * speed, sway = 30 + r('w') * 60;
        const yy = rise ? (height + 100) - ((r('y') * (height + 200) + f * sp / 30 * 3) % (height + 200))
                        : ((r('y') * (height + 200) + f * sp / 30 * 2.2) % (height + 200)) - 100;
        const xx = r('x') * width + Math.sin(f / 30 * (0.8 + r('p')) + r('o') * 6) * sway + (rise ? -f * .6 * speed : 0);
        const col = r('c') < .65 ? '#d9b048' : '#eee6d2';
        return <div key={i} style={{position: 'absolute', left: ((xx % width) + width) % width, top: yy, width: sz, height: sz * .7, background: col,
          transform: `rotate(${f * (r('rt') - .5) * 12 + r('r0') * 360}deg) scaleY(${Math.cos(f / 6 + r('fl') * 6)})`, boxShadow: '0 0 6px rgba(255,200,90,.25)'}} />;
      })}
    </AbsoluteFill>
  );
};

// 霧：兩層慢慢橫移的模糊色塊
export const Fog = ({opacity = .35, tint = '170,200,190'}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity}}>
      <div style={{position: 'absolute', left: -400 + f * .8, top: 420, width: 1500, height: 420, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${tint},.55), rgba(${tint},0))`, filter: 'blur(30px)'}} />
      <div style={{position: 'absolute', left: 900 - f * .5, top: 560, width: 1400, height: 380, borderRadius: '50%', background: `radial-gradient(closest-side, rgba(${tint},.45), rgba(${tint},0))`, filter: 'blur(40px)'}} />
    </AbsoluteFill>
  );
};

// 燭光閃爍：整體暖色光的強弱變化
export const Flicker = ({amount = .12, color = '255,150,60', x = '50%', y = '60%'}) => {
  const f = useCurrentFrame();
  const v = .5 + .3 * Math.sin(f * .9) + .2 * Math.sin(f * 2.3 + 1) + .15 * (random(`fl${Math.floor(f / 2)}`) - .5);
  return <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'soft-light', background: `radial-gradient(circle at ${x} ${y}, rgba(${color},${amount * (0.6 + v)}), rgba(0,0,0,0) 60%)`}} />;
};

export const Vignette = ({k = .75}) => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,${k}) 100%)`}} />
);

export const Grain = ({amount = .07}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: amount, mixBlendMode: 'overlay'}}>
      <svg width="100%" height="100%"><filter id={`g${f % 6}`}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed={f % 97} /></filter>
        <rect width="100%" height="100%" filter={`url(#g${f % 6})`} /></svg>
    </AbsoluteFill>
  );
};

export const Bars = () => (
  <>
    <div style={{position: 'absolute', left: 0, top: 0, width: '100%', height: BAR, background: '#000'}} />
    <div style={{position: 'absolute', left: 0, bottom: 0, width: '100%', height: BAR, background: '#000'}} />
  </>
);

// 字幕：放在下方黑邊裡，慢慢淡入淡出
export const Caption = ({text, from, to, size = 40}) => {
  const f = useCurrentFrame();
  const o = Math.min(lin(f, from, from + 18, 0, 1), lin(f, to - 18, to, 1, 0));
  if (f < from || f > to) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: (BAR - size * 1.4) / 2, textAlign: 'center', fontFamily: SERIF, fontSize: size,
      color: '#efe8d8', letterSpacing: LATIN ? '.03em' : '.18em', opacity: o, textShadow: '0 0 18px rgba(0,0,0,.9)'}}>{t(text)}</div>
  );
};

// 淡入／淡出黑
export const FadeBlack = ({inF = 0, outF = 0, dur}) => {
  const f = useCurrentFrame();
  const a = Math.max(inF ? lin(f, 0, inF, 1, 0) : 0, outF ? lin(f, dur - outF, dur, 0, 1) : 0);
  return <AbsoluteFill style={{background: '#000', opacity: a, pointerEvents: 'none'}} />;
};

// 160×90 的虛擬像素畫布，放大 12 倍
export const Px = ({children, shake = [0, 0], style = {}}) => (
  <svg width={1920} height={1080} viewBox="0 0 160 90" shapeRendering="crispEdges" style={{position: 'absolute', transform: `translate(${shake[0] * 12}px, ${shake[1] * 12}px)`, ...style}}>{children}</svg>
);
export const P = ({x, y, w = 1, h = 1, c, o = 1}) => <rect x={x} y={y} width={w} height={h} fill={c} opacity={o} />;
// 用字串畫像素圖：每個字元查 pal，'.' 是透明
export const Rows = ({rows, x, y, pal, o = 1}) => (
  <g opacity={o}>{rows.flatMap((r, j) => [...r].map((ch, i) => (ch === '.' || !pal[ch]) ? null : <rect key={`${i}-${j}`} x={x + i} y={y + j} width={1} height={1} fill={pal[ch]} />))}</g>
);
// 倒帶的雜訊：掃描線、橫向抖動、亮度閃
export const Glitch = ({strength = 1}) => {
  const f = useCurrentFrame();
  const bands = Array.from({length: 6}).map((_, i) => ({y: random(`gy${f}-${i}`) * 1080, h: 6 + random(`gh${f}-${i}`) * 40, dx: (random(`gx${f}-${i}`) - .5) * 80 * strength}));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'repeating-linear-gradient(to bottom, rgba(0,0,0,.35) 0px, rgba(0,0,0,.35) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px)'}} />
      {bands.map((b, i) => <div key={i} style={{position: 'absolute', left: b.dx, top: b.y, width: '100%', height: b.h, background: 'rgba(255,255,255,.08)', mixBlendMode: 'screen', borderTop: '2px solid rgba(255,60,60,.35)'}} />)}
      <AbsoluteFill style={{background: `rgba(255,255,255,${random(`gf${f}`) < .15 ? .15 : 0})`}} />
    </AbsoluteFill>
  );
};
