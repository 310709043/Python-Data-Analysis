const { chromium } = require('playwright');
module.exports = async function open(W=1920,H=1080){
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p = await b.newPage({viewport:{width:W,height:H}});
  const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.route('**/three.min.js', r=>r.fulfill({path:'deps/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
  await p.route('**/three@0.128.0/examples/js/**', r=>{ const u=r.request().url().split('three@0.128.0/')[1]; r.fulfill({path:'deps/node_modules/three/'+u,contentType:'application/javascript'}); });
  await p.addInitScript(()=>{ window.__noVideo = true; window.__rareChance = 0; window.__fragChance = 0; window.__noIdle = true; try{localStorage.setItem('seventh-funeral-settings-v1', JSON.stringify({quality:'high', master:0, music:0, sfx:0}));}catch(e){} });
  await p.goto('file://'+process.cwd()+'/test-funeral.html'); await p.waitForTimeout(1000);
  const ev=(f,a)=>p.evaluate(f,a); const Wt=(ms)=>p.waitForTimeout(ms);
  const until=async(f,ms=40000,a)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await ev(f,a)) return true; await Wt(150);} console.log('TIMEOUT', f.toString().slice(0,80)); return false; };
  await p.keyboard.press('Enter'); await Wt(500);
  await ev(()=>{ for (const id of ['splash','pressLayer','titleLayer']) document.getElementById(id).hidden=true; window.__noMeet=true; });
  await ev(()=>{ __dbg.S.chapter=0; __dbg.goHub(); }); await Wt(800); await ev(()=>__dbg.skipWake()); await until(()=>__dbg.S.mode==='hub' && !__dbg.S.wk, 60000);
  await ev(()=>{ __dbg.SET.scare='off'; __dbg.SET.cam=0.85; });
  return {b,p,ev,W:Wt,until,errs};
};
