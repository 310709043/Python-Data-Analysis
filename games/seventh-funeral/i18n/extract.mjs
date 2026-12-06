// 抽出遊戲裡所有會顯示的中文：HTML 文字、屬性、JS 字串與樣板字串
import fs from 'node:fs';
import * as acorn from 'acorn';
const src = fs.readFileSync(process.argv[2], 'utf8');
const CJK = /[㐀-鿿　-〿！-｠]/;
const HAN = /[㐀-鿿]/;
const plain = new Map(), pats = new Map();
const add = (m, k, where) => { if (!m.has(k)) m.set(k, {n: 0, at: where}); m.get(k).n++; };
const TAG = /<[^>]*>/g;
function segs(str, where, isTpl) {
  // 依 HTML 標籤切成文字節點
  for (let s of str.split(TAG)) {
    s = s.replace(/&nbsp;/g, ' ').trim(); if (!HAN.test(s)) continue;
    if (isTpl && /\{\d+\}/.test(s)) add(pats, s, where); else add(plain, s, where);
  }
}
// HTML 部分
const sIdx = [...src.matchAll(/<script>/g)].map(m => m.index);
const html = src.slice(0, sIdx[0]);
const body = html.slice(html.indexOf('</style>'));
for (const m of body.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]*)"/g)) if (HAN.test(m[1])) add(plain, m[1].trim(), 'attr');
segs(body.replace(/<[^>]*>/g, (t) => '<x>'), 'html', false);
// JS
for (const i of sIdx) {
  const end = src.indexOf('</script>', i); const code = src.slice(i + 8, end);
  const line0 = src.slice(0, i).split('\n').length;
  const ast = acorn.parse(code, {ecmaVersion: 'latest', locations: true});
  const walk = (n) => { if (!n || typeof n.type !== 'string') return;
    const where = line0 + n.loc.start.line - 1;
    if (n.type === 'Literal' && typeof n.value === 'string' && HAN.test(n.value)) segs(n.value, where, false);
    if (n.type === 'TemplateLiteral') {
      const q = n.quasis.map(x => x.value.cooked);
      if (q.some(x => HAN.test(x))) { let s = ''; q.forEach((x, k) => { s += x; if (k < n.expressions.length) s += `{${k}}`; }); segs(s, where, true); }
    }
    for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(ast);
}
const out = {plain: [...plain].map(([k, v]) => ({k, n: v.n, at: v.at})), pats: [...pats].map(([k, v]) => ({k, n: v.n, at: v.at}))};
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
console.log('plain', out.plain.length, 'pats', out.pats.length, 'han chars', out.plain.reduce((a, x) => a + [...x.k].filter(c => HAN.test(c)).length, 0) + out.pats.reduce((a, x) => a + [...x.k].filter(c => HAN.test(c)).length, 0));
