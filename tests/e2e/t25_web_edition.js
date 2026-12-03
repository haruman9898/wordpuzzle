// Web 版（EDITION=web。公開方針 v0.1）: ステージ40まで遊べる。41〜50 は出ない。26〜40 も無料。ステージ40のクリアで、「今遊べるのはここまで」
process.env.EDITION = 'web';
const {launch,state,fitOne} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const {b,ctx,p,errs} = await launch(393,760);
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.tut','1'); }catch(e){} });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(500);
  const e = await p.evaluate(()=>({ed:WP.EDITION,max:WP.MAX_STAGE,free:WP.FREE_STAGES,areas:WP.map.areas(),ver:document.querySelector('#scrTitle .ver')&&getComputedStyle(document.querySelector('#scrTitle .ver')).display}));
  ok(e.ed==='web' && e.max===40 && e.free===40,'Web edition: stages 1-40, all free ('+JSON.stringify(e)+')');
  ok(e.areas===8,'the map has 8 areas (stages 41-50 are not shown)');
  await p.evaluate(()=>{ for(let i=1;i<=39;i++) WP.progress.setStars(i,3); });
  const u = await p.evaluate(()=>({u26:WP.progress.unlocked(26),u40:WP.progress.unlocked(40),u41:WP.progress.unlocked(41),pw30:WP.progress.paywalled(30)}));
  ok(u.u26 && u.u40 && !u.u41 && !u.pw30,'stages 26-40 are playable for free; 41 is not');
  await p.evaluate(()=>{ WP.progress.setStars(40,3); });
  ok(!(await p.evaluate(()=>WP.progress.unlocked(41))),'even after clearing 40, stage 41 stays locked');
  await p.evaluate(()=>{ WP.flow.goSelect(); WP.map.view(8); }); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>document.querySelector('#mapNext').disabled),'on area 8 the ▶ button is disabled (there is no area 9)');
  ok(await p.evaluate(()=>WP.map.nodes().length===5),'area 8 shows its 5 stages');
  // ステージ40を遊ぶ → クリア画面に、エンディングの文
  await p.evaluate(()=>WP.flow.startStage(40));
  for(let i=0;i<40;i++){ if(await p.evaluate(()=>WP.flow.state())==='play') break; await p.waitForTimeout(250); }
  for(let n=0;n<160;n++){ const st=await p.evaluate(()=>WP.flow.state()); if(st==='result') break; const s=await state(p).catch(()=>null); if(s&&s.slots&&!s.slots.every(x=>x.filled)) await fitOne(p); else await p.waitForTimeout(300); }
  await p.waitForTimeout(1500);
  const note = await p.evaluate(()=>document.querySelector('#resNote').textContent);
  ok(/今遊べるのはここまで/.test(note),'stage 40 clear shows the "play up to here" message in the Web edition');
  ok(errs.filter(x=>!/Failed to load resource/.test(x)).length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
