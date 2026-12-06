// 把 prototype/seventh-funeral.html 變成完全離線的 app/：
// three.js 和字型改成讀本機檔案，影片一起複製。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '..', 'prototype');
const out = path.join(here, 'app');
const nm = path.join(here, 'node_modules');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });

let html = fs.readFileSync(path.join(src, 'seventh-funeral.html'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('找不到：' + from); html = html.split(from).join(to); };

// three.js
const three = path.join(nm, 'three');
fs.copyFileSync(path.join(three, 'build', 'three.min.js'), path.join(out, 'vendor', 'three.min.js'));
swap('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'vendor/three.min.js');
const ex = [...html.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/(examples\/js\/[A-Za-z/]+\.js)/g)].map((m) => m[1]);
for (const rel of new Set(ex)) {
  const dst = path.join(out, 'vendor', path.basename(rel));
  fs.copyFileSync(path.join(three, rel), dst);
  swap(`https://cdn.jsdelivr.net/npm/three@0.128.0/${rel}`, `vendor/${path.basename(rel)}`);
}

// 字型：fontsource（OFL）
let css = '';
const fonts = [['noto-serif-tc', ['500', '900']], ['noto-sans-tc', ['400', '500']], ['ibm-plex-mono', ['400', '500']],
  // 其他語言：简中／日文／韓文（v0.36 語言切換）
  ['noto-serif-sc', ['500', '900']], ['noto-sans-sc', ['400', '500']],
  ['noto-serif-jp', ['500', '900']], ['noto-sans-jp', ['400', '500']],
  ['noto-serif-kr', ['500', '900']], ['noto-sans-kr', ['400', '500']]];
for (const [pkg, weights] of fonts) {
  const dir = path.join(nm, '@fontsource', pkg);
  for (const w of weights) {
    let c = fs.readFileSync(path.join(dir, `${w}.css`), 'utf8');
    // 只留 woff2，路徑改到 fonts/
    c = c.replace(/url\(\.\/files\/([^)]+?\.woff2)\)\s*format\(['"]woff2['"]\)\s*,\s*url\(\.\/files\/[^)]+?\.woff\)\s*format\(['"]woff['"]\)/g, "url(./$1) format('woff2')");
    c = c.replace(/url\(\.\/files\/([^)]+?\.woff2)\)/g, 'url(./$1)');
    for (const m of c.matchAll(/url\(\.\/([^)]+?\.woff2)\)/g)) fs.copyFileSync(path.join(dir, 'files', m[1]), path.join(out, 'fonts', m[1]));
    css += c + '\n';
  }
  const lic = ['LICENSE', 'LICENSE.md', 'OFL.txt'].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
  if (lic) fs.copyFileSync(lic, path.join(out, 'fonts', `${pkg}-LICENSE.txt`));
}
fs.writeFileSync(path.join(out, 'fonts', 'fonts.css'), css);
html = html.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>\s*/g, '').replace(/<link[^>]+fonts\.gstatic\.com[^>]*>\s*/g, '');
// 遊戲檔是沒有 <head> 的片段：補一個，不然下面的字型連結和 CSP 都插不進去（只補 head，不加 doctype，維持跟網頁版一樣的排版模式）
if (!/<head[\s>]/i.test(html)) html = '<head>\n<meta charset="utf-8">\n</head>\n' + html;
if (!html.includes('</head>')) throw new Error('找不到 </head>');
html = html.replace('</head>', '<link rel="stylesheet" href="fonts/fonts.css">\n</head>');

// 不准連外：CSP
html = html.replace('<head>', `<head>\n<meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:">`);

const left = html.match(/https?:\/\/[^"'\s)]+/g) || [];
// fonts.googleapis.com 那一條是網頁版的語言字型備援：只有找不到 fonts/fonts.css 才會用，桌面版一定有，而且 CSP 也會擋
const bad = left.filter((u) => !/^https?:\/\/(www\.w3\.org)/.test(u) && !u.includes('family=Noto+Serif+${GF}'));
if (bad.length) console.warn('還有外部網址：', [...new Set(bad)].slice(0, 10));

fs.writeFileSync(path.join(out, 'index.html'), html);
fs.cpSync(path.join(src, 'video'), path.join(out, 'video'), { recursive: true });
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(out, 'vendor', 'three-LICENSE.txt'));
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`app/ 完成：${(size(out) / 1048576).toFixed(1)} MB`);
