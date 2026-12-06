// Record in-game music in real time: node music.js name secs ch mode(hub|combat|boss)
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const [,,name,secs,ch,mode]=process.argv;
 const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const p = await b.newPage({viewport:{width:160,height:90}});
 await p.route('**/three.min.js', r=>r.fulfill({path:'deps/node_modules/three/build/three.min.js',contentType:'application/javascript'}));
 await p.route('**/three@0.128.0/examples/js/**', r=>{ const u=r.request().url().split('three@0.128.0/')[1]; r.fulfill({path:'deps/node_modules/three/'+u,contentType:'application/javascript'}); });
 await p.addInitScript(()=>{ window.__noVideo = true; window.__rareChance = 0; window.__fragChance = 0; window.__noIdle = true;
   try{localStorage.setItem('seventh-funeral-settings-v1', JSON.stringify({quality:'low', master:.9, music:.8, sfx:0}));}catch(e){} });
 await p.goto('file://'+process.cwd()+'/test-funeral.html'); await p.waitForTimeout(1500);
 const ev=(f,a)=>p.evaluate(f,a); const W=(ms)=>p.waitForTimeout(ms);
 const until=async(f,ms=60000,a)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await ev(f,a)) return true; await W(150);} return false; };
 await p.keyboard.press('Enter'); await W(500);
 await ev(()=>{ for (const id of ['splash','pressLayer','titleLayer']) document.getElementById(id).hidden=true; window.__noMeet=true; __dbg.initAudio(); });
 await ev((c)=>{ __dbg.S.chapter=+c; __dbg.goHub(); }, ch); await W(800); await ev(()=>__dbg.skipWake()); await until(()=>__dbg.S.mode==='hub' && !__dbg.S.wk);
 await ev(()=>{ __dbg.SET.scare='off'; });
 if (mode!=='hub') { await ev(()=>__dbg.startRun()); await until(()=>__dbg.area==='run'); await W(800);
   for (let k=0;k<8;k++){ await ev(()=>{ const S=__dbg.S; if (S.mode==='boon') __dbg.takeBoon(S.offer[0]); }); await W(250); }
   await ev((m)=>{ const S=__dbg.S, R=S.runRooms.find(m==='boss'?(R=>R.boss):(R=>R.type==='combat')); S.room=R.idx; S.enterFrom=R.doors[0]; __dbg.enterRoom(); }, mode); await W(3000); }
 // keep player alive and away from trouble
 await ev(()=>{ setInterval(()=>{ const P=__dbg.P; P.hp=P.maxHp; },200); });
 const fps=await ev(()=>new Promise(r=>{let n=0;const t0=performance.now();function k(){n++; if(performance.now()-t0>2000) r(n/2); else requestAnimationFrame(k);} requestAnimationFrame(k);}));
 console.log('fps',fps,'seq',await ev(()=>__dbg.seq.mode));
 const data = await ev((secs)=>new Promise(res=>{ const ac=__dbg.outG.context; const dest=ac.createMediaStreamDestination(); __dbg.outG.connect(dest);
   const rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus', audioBitsPerSecond:256000}); const ch=[]; rec.ondataavailable=e=>ch.push(e.data);
   rec.onstop=async()=>{ const bl=new Blob(ch,{type:'audio/webm'}); const buf=new Uint8Array(await bl.arrayBuffer()); let s=''; for(let i=0;i<buf.length;i+=32768) s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768)); res(btoa(s)); };
   rec.start(); setTimeout(()=>rec.stop(), secs*1000); }), +secs);
 fs.mkdirSync('steam/audio',{recursive:true}); fs.writeFileSync(`steam/audio/${name}.webm`, Buffer.from(data,'base64')); console.log('saved', name);
 await b.close(); })();
