// 網頁版（放 itch.io 用）：node build-web.mjs --demo
// 做出一個資料夾，裡面是 index.html + video/ + vendor/，整包壓成 zip 上傳 itch.io 就能在瀏覽器玩（手機也有觸控）。
// three.js 放本機，不靠 CDN；程式一樣縮寫（防抄）。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { minify } from 'terser';

const DEMO = process.argv.includes('--demo');
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '..', 'prototype');
const out = path.join(here, DEMO ? 'dist-web-demo' : 'dist-web');
const three = path.join(here, 'node_modules', 'three');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });

let html = fs.readFileSync(path.join(src, 'seventh-funeral.html'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('找不到：' + from); html = html.split(from).join(to); };
fs.copyFileSync(path.join(three, 'build', 'three.min.js'), path.join(out, 'vendor', 'three.min.js'));
swap('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'vendor/three.min.js');
for (const rel of new Set([...html.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/(examples\/js\/[A-Za-z/]+\.js)/g)].map((m) => m[1]))) {
  fs.copyFileSync(path.join(three, rel), path.join(out, 'vendor', path.basename(rel)));
  swap(`https://cdn.jsdelivr.net/npm/three@0.128.0/${rel}`, `vendor/${path.basename(rel)}`);
}
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(out, 'vendor', 'three-LICENSE.txt'));

// 遊戲檔沒有 <head>：補一個（字型還是用 Google Fonts，連不上就用系統字）
if (!/<head[\s>]/i.test(html)) html = '<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>第七次葬禮 The Seventh Funeral</title>\n</head>\n' + html;
if (DEMO) html = html.replace('</head>', '<script>window.__SF_DEMO=1;</script>\n</head>');

const parts = html.split(/(<script>)([\s\S]*?)(<\/script>)/);
for (let i = 2; i < parts.length; i += 4) parts[i] = (await minify(parts[i], { compress: false, mangle: true, format: { comments: false, ascii_only: false } })).code;
html = parts.join('');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.cpSync(path.join(src, 'video'), path.join(out, 'video'), { recursive: true, filter: (f) => !DEMO || fs.statSync(f).isDirectory() || /^(opening|ch1)\./.test(path.basename(f)) });

const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`${path.basename(out)}/ 完成：${(size(out) / 1048576).toFixed(1)} MB`);

// 有 zip 指令（Mac、Linux）就順便壓好：itch.io 要的是「index.html 在 zip 最上層」
const zip = path.join(here, `${DEMO ? 'SeventhFuneralDemo' : 'SeventhFuneral'}-Web.zip`);
try { fs.rmSync(zip, { force: true }); execFileSync('zip', ['-qr', zip, '.'], { cwd: out }); console.log(`上傳 itch.io 用：${path.basename(zip)}`); }
catch (e) { console.log('沒有 zip 指令：把資料夾裡的東西（不是資料夾本身）壓成 zip 再上傳'); }
