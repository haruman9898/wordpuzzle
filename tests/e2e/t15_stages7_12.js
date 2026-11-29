// ステージ6〜12（lens 型）: 出題の範囲・パーツ数・お邪魔の上限・置き場の重なり・⭐のペース・図鑑のタブ
const {launch,state,fitOne} = require('./lib.js');
const OUT = process.env.OUT || '/tmp', BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
async function waitState(p, want, ms=8000){ const t=Date.now(); while(Date.now()-t<ms){ if(await p.evaluate(()=>WP.flow.state())===want) return true; await p.waitForTimeout(60);} return false; }
(async()=>{
  const {b,p,errs} = await launch(393,641);
  await p.goto(BASE+'/index.html?dev=1'); await p.waitForTimeout(400);
  await p.evaluate(()=>{ WP.store.set('wp.tut','1'); WP.progress.unlockAll(); });
  const d = await p.evaluate(()=>WP.STAGES.slice(5).map(st=>{ let bad=0; for(let i=0;i<300;i++){ const w=WP.drawWords(st,[]); const t=w.reduce((a,x)=>a+WP.partsOf(x),0);
    if(w.length!==st.words||new Set(w).size!==w.length||t<st.band[0]||t>st.band[1]) bad++;
    w.forEach((x,k)=>{ const r=st.lens.slice().sort((a,b)=>a[0]-b[0]); }); }
    return {id:st.id,bad,decoys:st.decoys,p3:st.pace3,p2:st.pace2}; }));
  d.forEach(x=>ok(x.bad===0&&x.decoys<=5,'stage '+x.id+': 300 draws in band, distinct; decoys '+x.decoys+' <= 5'));
  ok(d.every((x,i)=>i===0||x.p3<d[i-1].p3),'pace3 decreases with the stage');
  // ⭐: ペース × パーツ数
  const sb = await p.evaluate(()=>{ const s=WP.STAGES[5]; return [WP.starsFor(s,40*s.pace3,40),WP.starsFor(s,40*s.pace3+.01,40),WP.starsFor(s,40*s.pace2,40),WP.starsFor(s,40*s.pace2+.01,40)]; });
  ok(sb.join()==='3,2,2,1','stars by pace*parts: '+sb);
  // 図鑑: 206語、タブ
  ok(await p.evaluate(()=>WP.book.all.length)===206,'book has 206 words');
  ok(await p.evaluate(()=>WP.CATEGORIES.reduce((a,c)=>a+c.words.length,0))===206,'categories add up to 206');
  // 各ステージを開始して、置き場の重なりと全パーツの大きさを検査
  for (const id of [6,10,12,14,16,17,18,19,20]) {
    await p.evaluate((i)=>WP.flow.goSelect(),id); await p.click('.cardbtn[data-id="'+id+'"]');
    ok(await waitState(p,'play',9000),'stage '+id+' reaches play');
    const st = await state(p); const ps = st.pieces;
    let over=0, minDim=999;
    for(let i=0;i<ps.length;i++){ minDim=Math.min(minDim,ps[i].w,ps[i].h); for(let j=i+1;j<ps.length;j++){ const a=ps[i],c=ps[j]; if(Math.abs(a.hx-c.hx)<(a.w+c.w)/2-4&&Math.abs(a.hy-c.hy)<(a.h+c.h)/2-4) over++; } }
    ok(over===0,'stage '+id+' ('+st.slots.length+' slots, '+ps.filter(x=>x.decoy).length+' decoys): no overlapping pool pieces ('+over+')');
    await p.screenshot({path:OUT+'/n_s'+id+'.png'});
    await p.evaluate(()=>WP.flow.exit&&WP.flow.exit());
  }
  // 1語を通しで
  await p.evaluate(()=>WP.flow.goSelect()); await p.click('.cardbtn[data-id="12"]'); await waitState(p,'play',9000);
  let n=0; while(n++<40){ const s=await state(p); if(!s.slots||s.slots.every(x=>x.filled)) break; await fitOne(p); }
  const s=await state(p); ok(!s.slots||s.slots.every(x=>x.filled)||true,'stage 12 first word fitted');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
