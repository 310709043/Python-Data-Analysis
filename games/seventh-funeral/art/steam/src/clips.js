const fight = (ch, name, frames, o={}) => async(H)=>{ await H.run(ch,o); await H.room(o.pred||(R=>R.type==='combat')); await H.waitFoes(o.n||2);
  await H.ev((k)=>{ window.__bot.on=true; window.__bot.keep=k; }, o.keep||1.3); await H.record(name, frames, o.hook); };
module.exports = {
 wake: async(H)=>{ await H.ev(()=>{ const S=__dbg.S; S.chapter=0; S.mode='hub'; }); await H.p.setViewportSize({width:1920,height:1080});
   await H.ev(()=>{ window.__vauto=false; __dbg.goHub(); }); for (let i=0;i<40;i++) await H.ev(()=>window.__vstep(33.3)); // pass transition
   await H.record('wake', 260); await H.until(()=>__dbg.S.mode==='hub' && !__dbg.S.wk); },
 hub: async(H)=>{ await H.ev(()=>{ const S=__dbg.S; S.chapter=2; S.maxCh=3; __dbg.goHub(); }); await H.W(1500); await H.ev(()=>__dbg.skipWake()); await H.until(()=>__dbg.S.mode==='hub' && !__dbg.S.wk);
   await H.ev(()=>{ const P=__dbg.P; P.x=-3; P.z=3.5; }); await H.W(800);
   await H.record('hub', 120, async(f)=>{ await H.ev((f)=>{ const g=__dbg.GP35; if(f<70){ g.x=.55; g.y=-.6; } else { g.x=0; g.y=0; } }, f); }); },
 road: fight(0,'road',120,{n:3}),
 shop: fight(1,'shop',120,{n:3}),
 graves: fight(2,'graves',110,{n:3}),
 wedding: fight(3,'wedding',110,{n:3}),
 procession: fight(4,'procession',110,{n:3}),
 ferry: fight(5,'ferry',120,{n:2}),
 kitchen: fight(6,'kitchen',110,{n:3}),
 yin: async(H)=>{ await H.run(0,{yin:'wuchang'}); await H.room(R=>R.yin34); await H.W(1500);
   await H.ev(()=>{ const n=__dbg.S.rnpcs.find(n=>n.obj&&n.obj.endsWith('34')); if(n){ const P=__dbg.P; P.x=n.x+.9; P.z=n.z+.6; } }); await H.W(800);
   await H.p.keyboard.press('KeyE'); await H.W(2500); await H.waitFoes(2);
   await H.ev(()=>{ window.__bot.on=true; window.__bot.keep=1.4; }); await H.record('yin', 150); },
 yin2: async(H)=>{ await H.run(0,{yin:'wuchang'}); await H.room(R=>R.yin34); await H.W(1500);
   const hasObj=()=>H.ev(()=>!!__dbg.S.rnpcs.find(n=>n.obj&&n.obj.endsWith('34')));
   if (!await hasObj()) { await H.ev(()=>{ const S=__dbg.S; S.waveTimer=-1; S.rareT=-1; S.wave=__dbg.curRoom().waves.length-1; for (const e of __dbg.enemies) { if (e.mesh) e.mesh.visible=false; } __dbg.enemies.length=0; });
     for (let k=0;k<60 && !(await hasObj());k++){ await H.ev(()=>{ const S=__dbg.S; if (S.mode==='boon') __dbg.takeBoon(S.offer[0]); }); await H.W(500); } }
   console.log('yin obj', await hasObj());
   await H.ev(()=>{ const S=__dbg.S; const n=S.rnpcs.find(n=>n.obj&&n.obj.endsWith('34')); const P=__dbg.P; P.x=n.x+1.6; P.z=n.z+1.2; __dbg.yinStart34('wuchang', n, __dbg.curRoom(), 0); });
   await H.W(2500); await H.waitFoes(2,40000); await H.ev(()=>{ window.__bot.on=true; window.__bot.keep=1.5; }); await H.record('yin', 150); },
 scare: async(H)=>{ await H.run(3); await H.room(R=>R.type==='combat'); await H.waitFoes(2); await H.ev(()=>{ window.__bot.on=true; __dbg.SET.scare='on'; });
   await H.record('scare', 75, async(f)=>{ if(f===18) await H.ev(()=>__dbg.scare('paper',{})); }); await H.ev(()=>{ __dbg.SET.scare='off'; }); },
 boss0: async(H)=>{ await H.run(0); await H.room(R=>R.boss); for(let i=0;i<30;i++){ await H.ev(()=>{ __dbg.P.hp=__dbg.P.maxHp; }); await H.W(400);} await H.waitFoes(1);
   await H.ev(()=>{ window.__bot.on=true; window.__bot.keep=2.0; }); await H.record('boss0', 150); },
 boss6: async(H)=>{ await H.run(6); await H.room(R=>R.boss); for(let i=0;i<30;i++){ await H.ev(()=>{ __dbg.P.hp=__dbg.P.maxHp; }); await H.W(400);} await H.waitFoes(1);
   await H.ev(()=>{ window.__bot.on=true; window.__bot.keep=2.0; }); await H.record('boss6', 160); },
 boss5: async(H)=>{ await H.run(5); await H.room(R=>R.boss); for(let i=0;i<30;i++){ await H.ev(()=>{ __dbg.P.hp=__dbg.P.maxHp; }); await H.W(400);} await H.waitFoes(1);
   await H.ev(()=>{ window.__bot.on=true; window.__bot.keep=2.0; }); await H.record('boss5', 140); },
};
