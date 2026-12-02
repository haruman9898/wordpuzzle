// 最大ケース: 重い7文字の単語 + お邪魔5（HAMSTER 16パーツ + 5 = 21個）が、置き場に収まるか。小さい画面で測る
const {launch} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  let allOk=true;
  for (const [w,h] of [[375,667],[393,641],[360,640],[393,852]]) {
    const {b,p,errs} = await launch(w,h);
    await p.goto(BASE+'/index.html'); await p.waitForTimeout(400);
    await p.evaluate(()=>{ WP.store.set('wp.tut','1'); WP.flow.freePlay(); });
    const r = await p.evaluate(()=>{ const out=[]; ['HAMSTER','SNOWMAN','THUNDER','PRESENT','OCTOPUS'].forEach(word=>{ for(let k=0;k<6;k++){ WP.game.show(word,{animate:false,decoys:5,similar:true}); const d=WP.game.debug(); const ps=d.pieces; let over=0,minDim=999; for(let i=0;i<ps.length;i++){ minDim=Math.min(minDim,ps[i].w,ps[i].h); for(let j=i+1;j<ps.length;j++){ const a=ps[i],c=ps[j]; if(Math.abs(a.hx-c.hx)<(a.w+c.w)/2-4&&Math.abs(a.hy-c.hy)<(a.h+c.h)/2-4) over++; } } out.push({word,n:ps.length,over,minDim:Math.round(minDim)}); } }); return out; });
    const over = r.filter(x=>x.over>0), minD = Math.min(...r.map(x=>x.minDim));
    ok(over.length===0,w+'x'+h+': '+r[0].n+' pieces (HAMSTER) no overlap in '+r.length+' draws; thinnest piece '+minD+'px'+(over.length?' '+JSON.stringify(over[0]):''));
    allOk = allOk && over.length===0 && errs.length===0;
    await p.screenshot({path:'/tmp/claude-0/scratch/max_'+w+'x'+h+'.png'});
    await b.close();
  }
})();
