// 立体マップ（エリア5・6）と、無料版の壁: ステージ25クリア後、矢印でエリア6へ入ると案内カードが出て、ステージ26は始まらない
const {launch} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const T0=Date.now(); const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m+'  ['+((Date.now()-T0)/1000).toFixed(0)+'s]');
async function until(p, fn, t=60000){ const s=Date.now(); while(Date.now()-s<t){ if(await p.evaluate(fn)) return true; await p.waitForTimeout(250);} return false; }
(async()=>{
  process.env.MAP3D='1';
  const {b,ctx,p,errs} = await launch(393,760);
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.map3d','1'); localStorage.setItem('wp.tut','1'); localStorage.setItem('wp.map.v1', JSON.stringify({at:25})); }catch(e){} });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(400);
  await p.evaluate(()=>{ for(let i=1;i<=25;i++) WP.progress.setStars(i,3); });
  await p.click('#btnPlay');
  ok(await until(p,()=>WP.map.state().is3d && WP.map.state().area3d===5,150000),'area 5 shows in 3D (hero at stage 25)');
  let fr = p.frames().find(f=>f.url().includes('map3d'));
  await fr.waitForFunction(()=>window.__map3d && !document.querySelector('#arrNext').hidden,{timeout:40000}).catch(()=>{});
  ok(await fr.evaluate(()=>!document.querySelector('#arrNext').hidden),'area 5: the 次 arrow shows past the gate (area 6 can be visited)');
  await fr.evaluate(()=>document.querySelector('#arrNext').click());
  ok(await until(p,()=>WP.map.state().area===6 && WP.map.state().area3d===6 && WP.map.state().is3d,150000),'tapping 次 enters area 6 in 3D');
  ok(await until(p,()=>!document.querySelector('#paywall').hidden,150000),'the hero reaches stage 26: the paywall card appears');
  await p.screenshot({path:'/tmp/claude-0/scratch/pw3d.png'});
  await p.evaluate(()=>document.querySelector('#paywall [data-pw="close"]').click());
  fr = p.frames().find(f=>f.url().includes('map3d'));
  await fr.waitForFunction(()=>window.__map3d,{timeout:30000});
  await p.waitForTimeout(1500);
  ok(await fr.evaluate(()=>window.__map3d.nodeState(26)==='locked'),'in 3D, stage 26 is shown locked (the wall)');
  await fr.evaluate(()=>window.__map3d.tapId(26)); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>!document.querySelector('#paywall').hidden && WP.flow.state()!=='play' && WP.flow.state()!=='intro'),'tapping stage 26 shows the card again and does not start the stage');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
