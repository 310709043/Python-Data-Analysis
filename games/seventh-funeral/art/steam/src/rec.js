// Trailer clip recorder: virtual clock, frame-by-frame at 30fps, 1920x1080 jpeg.
// usage: node rec.js clipA clipB ...
const { chromium } = require('playwright'); const fs=require('fs');
const FPS=30;
(async()=>{ const want=process.argv.slice(2);
 const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p = await b.newPage({viewport:{width:640,height:360}});
 const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 await p.route('**/three.min.js', r=>r.fulfill({path:'deps/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
 await p.route('**/three@0.128.0/examples/js/**', r=>{ const u=r.request().url().split('three@0.128.0/')[1]; r.fulfill({path:'deps/node_modules/three/'+u,contentType:'application/javascript'}); });
 await p.addInitScript(()=>{
   window.__noVideo = true; window.__rareChance = 0; window.__fragChance = 0; window.__noIdle = true;
   try{localStorage.setItem('seventh-funeral-settings-v1', JSON.stringify({quality:'high', master:0, music:0, sfx:0, cam:.85}));}catch(e){}
   // virtual clock
   let vt=0; const d0=Date.now(); let q=[], id=1; const rp=performance.now.bind(performance);
   performance.now=()=>vt; Date.now=()=>d0+vt;
   window.requestAnimationFrame=(cb)=>{ const k=id++; q.push([k,cb]); return k; }; window.cancelAnimationFrame=(k)=>{ q=q.filter(x=>x[0]!==k); };
   window.__vstep=(ms)=>{ vt+=ms; const r=q; q=[]; for (const [,cb] of r) { try{ cb(vt); }catch(e){ console.error(e); } } };
   window.__vauto=true; setInterval(()=>{ if(window.__vauto) window.__vstep(33.3); }, 25);
   // bot: walk to nearest enemy and attack
   window.__bot={on:false, t:0, dash:0};
   window.__botStep=(dt)=>{ const B=window.__bot; if(!B.on||!window.__dbg) return; const D=__dbg, P=D.P; P.hp=P.maxHp;
     const E=D.enemies.filter(e=>e.alive&&e.state!=='spawn'); if(!E.length){ D.GP35.x=D.GP35.y=0; return; }
     let best=null, bd=1e9; for (const e of E){ const d=Math.hypot(e.x-P.x,e.z-P.z); if(d<bd){bd=d;best=e;} }
     const dx=best.x-P.x, dz=best.z-P.z, d=Math.max(.01,bd); const want=B.keep||1.3;
     if (d>want){ D.GP35.x=dx/d; D.GP35.y=dz/d; } else { D.GP35.x=dx/d*.05; D.GP35.y=dz/d*.05; }
     B.t-=dt; if (d<want+.6 && B.t<=0){ B.t=.32; const k=(c)=>{ document.dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c==='KeyJ'?'j':c,bubbles:true})); setTimeout(()=>document.dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c==='KeyJ'?'j':c,bubbles:true})),20); }; k('KeyJ'); }
   };
 });
 await p.goto('file://'+process.cwd()+'/test-funeral.html'); await p.waitForTimeout(1500);
 const ev=(f,a)=>p.evaluate(f,a); const W=(ms)=>p.waitForTimeout(ms);
 const until=async(f,ms=60000,a)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await ev(f,a)) return true; await W(150);} console.log('TIMEOUT', f.toString().slice(0,80)); return false; };
 await p.keyboard.press('Enter'); await W(500);
 await ev(()=>{ for (const id of ['splash','pressLayer','titleLayer']) document.getElementById(id).hidden=true; window.__noMeet=true; });
 await ev(()=>{ __dbg.S.chapter=0; __dbg.goHub(); }); await W(800); await ev(()=>__dbg.skipWake()); await until(()=>__dbg.S.mode==='hub' && !__dbg.S.wk, 60000);
 await ev(()=>{ __dbg.SET.scare='off'; __dbg.SET.cam=.85; });
 const H = {p,ev,W,until};
 H.small=()=>p.setViewportSize({width:640,height:360});
 H.run=async(ch,o={})=>{ await H.small();
   await ev(([c,o])=>{ const S=__dbg.S; S.chapter=c; S.maxCh=Math.max(S.maxCh||0,c); S.eighth=!!o.eighth; S.mode='hub'; S.runRooms=null; window.__yin34=o.yin?1:0; if(o.yin) window.__yinKind=o.yin; }, [ch,o]);
   await ev(()=>__dbg.startRun()); await until(()=>__dbg.area==='run'); await W(800);
   for (let k=0;k<8;k++){ await ev(()=>{ const S=__dbg.S; if (S.mode==='boon') __dbg.takeBoon(S.offer[0]); }); await W(250); }
   await until(()=>__dbg.S.mode==='run',20000); };
 H.room=async(pred)=>{ await ev((ps)=>{ const f=eval(ps); const S=__dbg.S, R=S.runRooms.find(f); R.night=false; R.barks=0; S.room=R.idx; S.enterFrom=R.doors[0]||'s'; __dbg.enterRoom(); }, pred.toString()); await W(1500); };
 H.waitFoes=async(n=2,ms=60000)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ const k=await ev(()=>{ __dbg.P.hp=__dbg.P.maxHp; return __dbg.enemies.filter(e=>e.alive&&e.state!=='spawn').length; }); if(k>=n) return true; await W(300);} return false; };
 H.record=async(name, frames, hook)=>{ const dir=`steam/trailer/${name}`; fs.mkdirSync(dir,{recursive:true});
   await p.setViewportSize({width:1920,height:1080}); await W(1200);
   await ev(()=>{ window.__vauto=false; }); for (let i=0;i<3;i++) await ev(()=>window.__vstep(33.3));
   for (let f=0; f<frames; f++){ if (hook) await hook(f); await ev(()=>{ window.__botStep(1/30); window.__vstep(1000/30); }); await p.screenshot({path:`${dir}/${String(f).padStart(5,'0')}.jpg`, type:'jpeg', quality:93}); }
   await ev(()=>{ window.__vauto=true; window.__bot.on=false; __dbg.GP35.x=__dbg.GP35.y=0; }); await H.small(); console.log('clip', name, frames); };
 const clips=require('./clips.js');
 for (const k of want) { try { const t0=Date.now(); await clips[k](H); console.log(k,'done',((Date.now()-t0)/1000|0)+'s'); } catch(e){ console.log('ERR',k,e.message); } }
 console.log(errs.slice(0,5).join('\n')||'no page errors'); await b.close(); })();
