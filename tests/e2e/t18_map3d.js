// 立体マップ（試作 /map3d/）: 読み込めて、エラーがなく、主人公が進むと飾りが立ち、たたむと畳まれる（ソフトウェア描画なので、速さは見ない）
const {chromium}=require('playwright');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:393,height:760}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text().slice(0,200)); });
  await p.goto(BASE+'/map3d/index.html',{waitUntil:'load'});
  for(let i=0;i<80;i++){ if(await p.evaluate(()=>!!window.__map3d)) break; await p.waitForTimeout(300); }
  ok(await p.evaluate(()=>!!window.__map3d),'3D map page loads');
  const open0 = await p.evaluate(()=>window.__map3d.pieces.filter(x=>x.open).length);
  await p.evaluate(()=>window.__map3d.go(4));
  for(let i=0;i<150;i++){ await p.waitForTimeout(300); const s=await p.evaluate(()=>window.__map3d.state); if(Math.abs(s.goal-s.s)<1e-3) break; }   // ソフトウェア描画は遅いので、着くまで待つ
  const r = await p.evaluate(()=>({s:window.__map3d.state.s, open:window.__map3d.pieces.filter(x=>x.open).length, n:window.__map3d.pieces.length}));
  ok(r.s>0.68,'hero walks along the road to stage 4 (s='+r.s.toFixed(2)+')');
  ok(r.open>open0,'pieces ahead of the hero rise ('+open0+' -> '+r.open+' of '+r.n+')');
  await p.click('#bFold'); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>window.__map3d.pieces.filter(x=>x.open).length)===0,'folding puts every piece down');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
