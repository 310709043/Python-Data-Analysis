// 從網頁原型截出劇情動畫用的 1920×1080 場景圖（藏起介面和主角，鏡頭固定在指定位置）。
// 用法（在 cutscenes/ 底下）：npm i -D playwright && node tools/capture-shots.js
// 需要網路載入 three.js（原型從 CDN 載）。
const fs = require('fs'), path = require('path');
const {chromium} = require('playwright');
const SRC = path.join(__dirname, '../../prototype/seventh-funeral.html');
const TMP = path.join(__dirname, '../out/cine.html');
const shots = [
  {name: 'road_wide', build: 'road', pos: [0, 6.5, 13], look: [0, 0.8, -4]},
  {name: 'road_low', build: 'road', pos: [0.4, 1.3, 6.5], look: [0, 1.1, -6]},
  {name: 'hall_wide', build: 'hub1', pos: [0, 5.2, 9.5], look: [0, 1.2, -2.5]},
  {name: 'hall_coffin', build: 'hub1', pos: [3.6, 2.4, 3.2], look: [0.9, 1.0, -1.3]},
  {name: 'hall_coffin_f5', build: 'hub5', pos: [3.6, 2.4, 3.2], look: [0.9, 1.0, -1.3]},
  {name: 'hall_empty', build: 'hub1', pos: [0, 5.2, 9.5], look: [0, 1.2, -2.5], hideNpcs: true},   // 表結局：道士和娘都不在了
  {name: 'hall_green', build: 'hub7', pos: [0, 4.2, 8.2], look: [0, 1.3, -2.5], green: true},       // 真結局：綠色燭火
];
let s = fs.readFileSync(SRC, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('原型結構變了，找不到：' + a.slice(0, 50)); s = s.replace(a, b); };
rep("  const k = 1 - Math.exp(-raw * (S.mode === 'title' ? 1 : 5));",
  "  if (window.__cine) { camT.set(...window.__cine.pos); lookT.set(...window.__cine.look); camPos.copy(camT); look.copy(lookT); }\n  const k = 1 - Math.exp(-raw * (S.mode === 'title' ? 1 : 5));");
rep('/* ================= boot ================= */', 'window.__dbg={S,P,pMesh,pShadow,perf,buildHub,buildRoom,get lights(){return lights},get flames(){return flames},get npcs(){return npcs}};\n/* ================= boot ================= */');
rep('</style>', '.hud,.cds,.boss,.prompt,.call,.toast,.dlg,.pad,.layer{display:none!important}</style>');
fs.mkdirSync(path.dirname(TMP), {recursive: true}); fs.writeFileSync(TMP, s);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1920, height: 1080}, deviceScaleFactor: 1});
  await p.goto('file://' + TMP); await p.waitForTimeout(3500);
  for (const sh of shots) {
    await p.evaluate((sh) => { const d = __dbg; d.perf.cool = 1e9; d.S.mode = 'cine'; d.S.fade = 0; d.S.onFade = null;
      if (sh.build === 'road') d.buildRoom(0); else { d.S.funeral = sh.build === 'hub5' ? 5 : sh.build === 'hub7' ? 7 : 1; d.buildHub(); }
      if (sh.hideNpcs) for (const n of d.npcs) n.mesh.visible = false;
      if (sh.green) { for (const l of d.lights) { l.l.color.setHex(0x6dffa8); l.base *= 1.2; } for (const fl of d.flames) fl.f.material.color.setHex(0x8dffb8); }
      d.P.x = 0; d.P.z = 40; d.pMesh.material.visible = false; d.pShadow.visible = false; window.__cine = {pos: sh.pos, look: sh.look}; }, sh);
    await p.waitForTimeout(4000);
    await p.screenshot({path: path.join(__dirname, `../public/${sh.name}.jpg`), type: 'jpeg', quality: 92});
    console.log('截好了', sh.name);
  }
  await b.close();
})();
