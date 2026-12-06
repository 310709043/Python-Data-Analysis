// Steam screenshots 1920x1080: node shots.js [scene...]
const open=require('./shots_base.js');
(async()=>{ const want=process.argv.slice(2); const {b,p,ev,W,until,errs}=await open(1920,1080);
 const small=()=>p.setViewportSize({width:480,height:270}), big=async()=>{ await p.setViewportSize({width:1920,height:1080}); await W(2500); };
 const god=()=>ev(()=>{ const P=__dbg.P, S=__dbg.S; P.hp=P.maxHp; P.inv=0; S.hurt=0; P.hurtA=0; });
 const run=async(ch, opts={})=>{ await small();
   await ev(([c,o])=>{ const S=__dbg.S; S.chapter=c; S.maxCh=Math.max(S.maxCh||0,c); S.mode='hub'; S.runRooms=null; if(o.yin){window.__yin34=1; window.__yinKind=o.yin;} else window.__yin34=0; }, [ch,opts]);
   await ev(()=>__dbg.startRun()); await until(()=>__dbg.area==='run',60000); await W(800);
   for (let q=0;q<6;q++){ await ev(()=>{ const S=__dbg.S; if (S.mode==='boon') __dbg.takeBoon(S.offer[0]); }); await W(300); }
   await until(()=>__dbg.S.mode==='run',20000); };
 const goRoom=async(pred)=>{ await ev((ps)=>{ const f=eval(ps); const S=__dbg.S, R=S.runRooms.find(f); R.night=false; R.barks=0; S.room=R.idx; S.enterFrom=R.doors[0]||'s'; __dbg.enterRoom(); }, pred.toString()); await W(600); };
 const fight=async(n=2, ms=60000, opt={})=>{ // wait until n enemies awake, pull player in near them
   const t0=Date.now(); while(Date.now()-t0<ms){ await god(); const k=await ev(()=>__dbg.enemies.filter(e=>e.alive&&e.state!=='spawn').length); if(k>=n) break; await W(400); }
   await ev(([px,pz,r])=>{ const B=__dbg.bounds, P=__dbg.P; const cx=(B.minX+B.maxX)/2+px, cz=(B.minZ+B.maxZ)/2+pz; P.x=cx; P.z=cz;
     const E=__dbg.enemies.filter(e=>e.alive&&!e.isBoss); const n=E.length; E.forEach((e,i)=>{ const a=-Math.PI*.15 - i*(Math.PI*1.3/Math.max(1,n-1)); e.x=cx+Math.cos(a)*r*(1+.25*(i%2)); e.z=cz+Math.sin(a)*r*.8*(1+.25*(i%2)); if(e.mesh){e.mesh.position.x=e.x; e.mesh.position.z=e.z;} }); }, [opt.px||0, opt.pz||0.6, opt.r||2.6]);
   for(let i=0;i<5;i++){ await god(); await W(400);} };
 const snap=async(name, attack=true)=>{ await big(); await god(); if(attack){ await p.keyboard.down('KeyJ'); await W(700); } await god(); await p.screenshot({path:`steam/shots/${name}.png`}); if(attack) await p.keyboard.up('KeyJ'); console.log('shot',name); };
 require('fs').mkdirSync('steam/shots',{recursive:true});
 const scenes={
  hub: async()=>{ await big(); await ev(()=>{ const P=__dbg.P; P.x=0; P.z=1.5; }); await W(2000); await snap('01-hub',false); },
  road: async()=>{ await run(0); await goRoom(R=>R.type==='combat'); await fight(3); await snap('02-road-combat'); },
  shop: async()=>{ await run(1); await goRoom(R=>R.type==='combat'); await fight(3); await snap('03-effigy-shop'); },
  ferry: async()=>{ await run(5); await goRoom(R=>R.type==='combat'); await fight(3); await snap('04-ferry'); },
  yin: async()=>{ await run(0,{yin:'wuchang'}); await goRoom(R=>R.yin34); await W(1500);
     await ev(()=>{ const n=__dbg.S.rnpcs.find(n=>n.obj&&n.obj.endsWith('34')); if(n){ const P=__dbg.P; P.x=n.x+.9; P.z=n.z+.4; } }); await W(800);
     await p.keyboard.press('KeyE'); await W(1500); await fight(2,40000); await snap('05-wuchang'); },
  boss: async()=>{ await run(6); await goRoom(R=>R.boss); for(let i=0;i<40;i++){ await god(); await W(500);} await fight(1,40000); await snap('06-boss-kitchen'); },
  graves: async()=>{ await run(2); await goRoom(R=>R.type==='combat'); await fight(3); await snap('07-grave-plaza'); },
  wedding: async()=>{ await run(3); await goRoom(R=>R.type==='combat'); await fight(3); await snap('09-wedding-hall'); },
  procession: async()=>{ await run(4); await goRoom(R=>R.type==='combat'); await fight(3); await snap('10-procession'); },
  boss0: async()=>{ await run(0); await goRoom(R=>R.boss); for(let i=0;i<40;i++){ await god(); await W(500);} await fight(1,40000); await snap('08-boss-road'); },
 };
 for (const k of (want.length?want:Object.keys(scenes))) { try { await scenes[k](); } catch(e){ console.log('ERR',k,e.message); } }
 console.log(errs.slice(0,5).join('\n')||'no page errors'); await b.close(); })();
