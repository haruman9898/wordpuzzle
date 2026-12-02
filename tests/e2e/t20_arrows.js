// エリアの矢印: ゲートの先（つぎのエリア）と、最初のますの手前（まえのエリア）。立体マップ（ソフトウェア描画）
const {launch} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const T0=Date.now(); const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m+'  ['+((Date.now()-T0)/1000).toFixed(0)+'s]');
async function until(p, fn, t=60000){ const s=Date.now(); while(Date.now()-s<t){ if(await p.evaluate(fn)) return true; await p.waitForTimeout(250);} return false; }
const SHOT = process.env.SHOT || '';
(async()=>{
  process.env.MAP3D='1';
  const {b,ctx,p,errs} = await launch(393,760);
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.map3d','1'); localStorage.setItem('wp.tut','1'); localStorage.setItem('wp.map.v1', JSON.stringify({at:5})); }catch(e){} });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(400);
  await p.evaluate(()=>{ [1,2,3,4,5].forEach(i=>WP.progress.setStars(i,3)); });
  await p.click('#btnPlay');
  ok(await until(p,()=>WP.map.state().is3d,120000),'3D map (area 1)');
  let fr = p.frames().find(f=>f.url().includes('map3d'));
  await fr.waitForFunction(()=>window.__map3d && !document.querySelector('#arrNext').hidden,{timeout:30000}).catch(()=>{});
  ok(await fr.evaluate(()=>!document.querySelector('#arrNext').hidden),'area 1, cleared stage 5: the 次 arrow shows past the gate');
  ok(await fr.evaluate(()=>document.querySelector('#arrPrev').hidden),'area 1: no 前 arrow (stage 1 has nothing before it)');
  if(SHOT) await p.screenshot({path:SHOT+'_a1.png'});
  await fr.evaluate(()=>document.querySelector('#arrNext').click());
  ok(await until(p,()=>WP.map.state().area===2 && WP.map.state().area3d===2 && WP.map.state().is3d,120000),'tapping 次 enters area 2 (3D)');
  ok(await until(p,()=>WP.map.state().at===6 && !WP.map.state().busy,120000),'the hero walked in to stage 6');
  fr = p.frames().find(f=>f.url().includes('map3d'));
  await fr.waitForFunction(()=>window.__map3d,{timeout:30000});
  await p.waitForTimeout(1500);
  const vis = await fr.evaluate(()=>({prev:!document.querySelector('#arrPrev').hidden,next:!document.querySelector('#arrNext').hidden}));
  ok(vis.prev,'area 2: the 前 arrow shows before the first stage'); ok(!vis.next,'area 2: no 次 arrow while area 3 is closed');
  if(SHOT) await p.screenshot({path:SHOT+'_a2.png'});
  await fr.evaluate(()=>document.querySelector('#arrPrev').click());
  ok(await until(p,()=>WP.map.state().area===1 && WP.map.state().area3d===1 && WP.map.state().is3d && WP.map.state().at===5 && !WP.map.state().busy,120000),'tapping 前 goes back to area 1, standing on stage 5');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
