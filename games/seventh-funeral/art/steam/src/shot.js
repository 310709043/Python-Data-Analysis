const { chromium } = require('playwright');
(async()=>{ const [,,file,out,w,h,sel,transparent]=process.argv; const b=await chromium.launch(); const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});
const [fp,q]=file.split('?'); await p.goto('file://'+require('path').resolve(fp)+(q?'?'+q:'')); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(600);
const el = sel? await p.$(sel): null; await (el||p).screenshot({path:out, omitBackground: transparent==='1'}); await b.close(); })();
