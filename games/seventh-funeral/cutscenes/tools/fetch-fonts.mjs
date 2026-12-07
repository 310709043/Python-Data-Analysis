// 下載各語言影片字幕用的字型子集（Google Fonts 的 text= 參數，只含用到的字）→ public/fonts/serif<w>-<lang>.ttf
// 繁中（原文）是 serif<w>.ttf，也包含符上、章上的字（i18n.js 的 INWORLD）；其他語言的影片會拿它當後備
// 用法：node tools/fetch-fonts.mjs   （需要 curl）
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const src = fs.readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
const rows = [...src.matchAll(/^\s*'([^']+)':\s*\[(.+)\],\s*$/gm)].map((m) => [m[1], [...m[2].matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)].map((x) => x[1] ?? x[2])]);
const FAM = {'zh-TW': 'Noto Serif TC', 'zh-CN': 'Noto Serif SC', en: 'Noto Serif', ja: 'Noto Serif JP', ko: 'Noto Serif KR'};
const INWORLD = (/INWORLD = '([^']*)'/.exec(src) || [])[1] || '';
const COL = {'zh-CN': 0, en: 1, ja: 2, ko: 3};
const ascii = Array.from({length: 95}, (_, i) => String.fromCharCode(32 + i)).join('');
for (const [lang, fam] of Object.entries(FAM)) {
  let text = (lang === 'zh-TW' ? rows.map(([k]) => k).join('') + INWORLD + '「」' : rows.map(([k, v]) => v[COL[lang]]).join('')) + ascii + '—…·　';
  if (lang !== 'en') text += '第七次葬禮';
  text = [...new Set(text)].join('');
  for (const w of ['400', '900']) {
    // Noto Serif（拉丁）沒有 900 以外的問題；SC／JP／KR 都有 900
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam)}:wght@${w}&text=${encodeURIComponent(text)}`;
    const css = execFileSync('curl', ['-sfL', url], {encoding: 'utf8'});
    const m = /url\((https:[^)]+)\)/.exec(css); if (!m) throw new Error(`no font url for ${lang} ${w}`);
    const out = new URL(`../public/fonts/serif${w}${lang === 'zh-TW' ? '' : '-' + lang}.ttf`, import.meta.url);
    execFileSync('curl', ['-sfL', '-o', out.pathname, m[1]]);
    console.log(lang, w, fs.statSync(out).size, 'bytes', [...text].length, 'chars');
  }
}
