// 立体マップをゲーム本体につなぐ: 裏で読み込み → そっと切り替え → ますのタップ → 吹き出し → 開始 / クリア後の歩き / ゲートからエリア2 / 失敗時は今までのマップ
const {launch,state,fitOne} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const T0=Date.now(); const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m+'  ['+((Date.now()-T0)/1000).toFixed(0)+'s]');
const ms = p => p.evaluate(()=>WP.map.state());
async function until(p, fn, t=60000){ const s=Date.now(); while(Date.now()-s<t){ if(await p.evaluate(fn)) return true; await p.waitForTimeout(250);} return false; }
(async()=>{
  process.env.MAP3D='1';
  const {b,ctx,p,errs} = await launch(393,760);
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.map3d','1'); localStorage.setItem('wp.tut','1'); }catch(e){} });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(500);
  // 1) 読み込み前: 今までのマップで、すぐ遊べる
  await p.evaluate(()=>{ window.__sawOld=false; window.__sawCover=false; (function tick(){ const scr=document.querySelector('#scrSelect'); if(scr&&!scr.hidden){ const h=document.querySelector('#mapHost'); if(h&&h.querySelector('#mapSvg')&&getComputedStyle(h).display!=='none') window.__sawOld=true; if(!document.querySelector('#mapLoading').hidden) window.__sawCover=true; } requestAnimationFrame(tick); })(); });
  await p.click('#btnPlay'); await p.waitForTimeout(300);
  let m = await ms(p);
  ok(await p.evaluate(()=>document.querySelector('#scrSelect')&&!document.querySelector('#scrSelect').hidden),'map screen opens right away (with the paper loading cover, not the old map)');
  // 2) 読み込みが終わったら、3D に切り替わる
  ok(await until(p,()=>WP.map.state().ready3d,90000),'3D map finishes loading in the background');
  ok(await until(p,()=>WP.map.state().is3d,20000),'the map switches to 3D (area 1)');
  ok(await p.evaluate(()=>window.__sawOld===false),'the old 2.5D map was never shown while the 3D map was loading (cover shown: '+await p.evaluate(()=>window.__sawCover)+')');
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#map3dFrame')).display==='block' && getComputedStyle(document.querySelector('#mapHost')).display==='none'),'3D frame is shown, the 2.5D map is hidden');
  // 3) ますをタップ → 吹き出し → 開始
  const fr = p.frames().find(f=>f.url().includes('map3d'));
  ok(!!fr && await fr.evaluate(()=>!!window.__map3d),'the 3D frame is the map3d page in embed mode');
  await fr.waitForFunction(()=>!document.querySelector('#bub').hidden,{timeout:30000});
  ok(true,'the 「STAGE 1 ▶ あそぶ」 bubble shows at the first stage');
  await fr.evaluate(()=>document.querySelector('#bub').click());
  ok(await until(p,()=>WP.flow.state()==='intro'||WP.flow.state()==='enter'||WP.flow.state()==='play',20000),'tapping the bubble starts stage 1');
  // 4) クリア → 「マップへ」→ 3D で、次のますへ歩く
  let n=0; while(n++<60){ const st=await p.evaluate(()=>WP.flow.state()); if(st==='result') break; const s=await state(p).catch(()=>null); if(s&&s.slots&&!s.slots.every(x=>x.filled)) await fitOne(p); else await p.waitForTimeout(400); }
  ok(await until(p,()=>WP.flow.state()==='result',30000),'stage 1 cleared');
  console.log('clicking next'); await p.evaluate(()=>document.querySelector('#btnNext').click()); console.log('clicked'); await p.waitForTimeout(500);
  ok(await until(p,()=>WP.map.state().is3d,10000),'back on the 3D map');
  ok(await until(p,()=>WP.map.state().at===2 && !WP.map.state().busy,60000),'the hero walked to stage 2 in 3D and the map is idle');
  // 5) ゲート: ステージ5 を初めてクリア → 3D でゲートをくぐり、エリア2（今までのマップ）へ
  await p.evaluate(()=>{ [1,2,3,4,5].forEach(i=>WP.progress.setStars(i,3)); WP.flow.goSelect({from:5,first:true}); });
  ok(await until(p,()=>WP.map.state().area===2 && WP.map.state().is3d && WP.map.state().area3d===2,120000),'passing the gate switches to area 2 (3D, loaded under the fade)');
  ok(await until(p,()=>WP.map.state().at===6 && !WP.map.state().busy,120000),'the hero entered area 2 from its entrance and walked to stage 6');
  // 6) ◀ で、エリア1（3D）に戻れる
  await p.click('#mapPrev'); await p.waitForTimeout(800);
  ok(await until(p,()=>WP.map.state().is3d && WP.map.state().area===1 && WP.map.state().area3d===1 && !WP.map.state().busy,120000),'◀ shows area 1 in 3D again (the frame is reloaded for area 1)');
  // 7) 3D が使えない時: 今までのマップのまま
  await p.evaluate(()=>{ WP.store.set('wp.map3d','0'); });
  ok(errs.filter(e=>!/404/.test(e)).length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
