// 立体マップ（試作 /map3d/）: 読み込めて、エラーがなく、主人公が進むと飾りが立ち、たたむと畳まれる（ソフトウェア描画なので、速さは見ない）
const {chromium}=require('playwright');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const ctx=await b.newContext({viewport:{width:393,height:760}});
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.unlockAll','1'); }catch(e){} });   // 鍵のますへも行けるように
  const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text().slice(0,200)); });
  await p.goto(BASE+'/map3d/index.html',{waitUntil:'load'});
  for(let i=0;i<80;i++){ if(await p.evaluate(()=>!!window.__map3d)) break; await p.waitForTimeout(300); }
  ok(await p.evaluate(()=>!!window.__map3d),'3D map page loads');
  // 止まっている時は、正面（反転しない）
  ok(await p.evaluate(()=>{ const m=window.__map3d; return !m.state.walking; }),'hero starts standing');
  const open0 = await p.evaluate(()=>window.__map3d.pieces.filter(x=>x.open).length);
  await p.evaluate(()=>window.__map3d.go(4));
  for(let i=0;i<150;i++){ await p.waitForTimeout(300); const s=await p.evaluate(()=>window.__map3d.state); if(Math.abs(s.goal-s.s)<1e-3) break; }   // ソフトウェア描画は遅いので、着くまで待つ
  const r = await p.evaluate(()=>({n4:window.__map3d.NODE_S[3], s:window.__map3d.state.s, open:window.__map3d.pieces.filter(x=>x.open).length, n:window.__map3d.pieces.length}));
  ok(Math.abs(r.s-r.n4)<0.01,'hero walks along the road to stage 4 (s='+r.s.toFixed(3)+' / node '+r.n4.toFixed(3)+')');
  ok(r.open>open0,'pieces ahead of the hero rise ('+open0+' -> '+r.open+' of '+r.n+')');
  ok(await p.evaluate(()=>window.__map3d.state.facing!==undefined && !window.__map3d.state.walking),'hero has stopped at the node');
  await p.evaluate(()=>{ window.__map3d.state.folded=true; }); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>window.__map3d.pieces.filter(x=>x.open).length)===0,'folding puts every piece down');
  // ボタンは、なくなった（ますのタップで動く）
  ok(await p.evaluate(()=>!document.querySelector('#bar, #bGo, #bBack, #bFold')),'no bottom buttons (nodes are tapped instead)');
  // 背の高い飾りが、ますや星の手前に立って、隠さない
  const occ = await p.evaluate(()=>{ const m=window.__map3d; return m.pieces.filter(q=>!q.free && q.w && m.blocksNode(q.x,q.z,q.w,q.hgt)).map(q=>q.x.toFixed(1)+','+q.z.toFixed(1)); });
  ok(occ.length===0,'no decoration hides a node or its stars ('+occ.length+' violations; moved/replaced: '+await p.evaluate(()=>window.__map3d.placeLog.length)+')');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  // エリア2〜4: 読み込めて、飾りが並び、エラーがない
  for (const area of [2,3,4,5,6,7,8,9,10]) {
    const q=await ctx.newPage(); const e2=[]; q.on('pageerror',e=>e2.push(e.message)); q.on('console',m=>{ if(m.type()==='error') e2.push(m.text().slice(0,160)); });
    await q.goto(BASE+'/map3d/index.html?area='+area,{waitUntil:'load'});
    for(let i=0;i<200;i++){ if(await q.evaluate(()=>!!window.__map3d)) break; await q.waitForTimeout(300); }
    const r=await q.evaluate(()=>{ const m=window.__map3d; return { n:m.pieces.length, nodes:m.nodes.length, bad:m.pieces.filter(x=>!x.free&&x.w&&m.blocksNode(x.x,x.z,x.w,x.hgt)).length }; });
    ok(r.n>=25 && r.nodes===5 && r.bad===0 && e2.length===0,'area '+area+' loads: '+r.n+' pieces, 5 nodes, no piece hides a node, no errors '+e2.join('|'));
    await q.close();
  }
  await b.close();
})();
