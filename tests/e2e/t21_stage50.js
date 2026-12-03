// 全50ステージ: 表の値・出題・星・無料版の壁（ステージ26〜は wp.paid が要る）・似た形のお邪魔
const {launch} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const {b,p,errs} = await launch(393,760);
  await p.goto(BASE+'/index.html?dev=1'); await p.waitForTimeout(400);
  await p.evaluate(()=>{ WP.store.set('wp.tut','1'); WP.progress.clear(); });
  const t = await p.evaluate(()=>({n:WP.STAGES.length, ids:WP.STAGES.every((s,i)=>s.id===i+1), lim:WP.STAGES.map(s=>s.limit), dec:WP.STAGES.map(s=>s.decoys), sim:WP.STAGES.map(s=>s.similar?1:0).join(''), words:WP.STAGES.map(s=>s.words).join('')}));
  ok(t.n===50 && t.ids,'50 stages, ids 1..50');
  ok(t.lim[0]===25 && t.lim[5]===35 && t.lim[24]===60 && t.lim[49]===85,'time limits follow the table ('+[t.lim[0],t.lim[5],t.lim[24],t.lim[49]]+')');
  ok(t.dec.slice(0,8).every(x=>x===0) && t.dec[8]===1 && t.dec[24]===3 && t.dec[45]===5 && t.dec[49]===5 && Math.max(...t.dec)<=5,'decoys per word: 0 until stage 8, 1 at 9, 3 at 25, 5 from 46');
  ok(t.sim[13]==='1' && t.sim[12]==='0' && t.sim[15]==='0' && t.sim[16]==='1','similar-shape decoys: off at 13, on at 14, off at 16, on at 17');
  ok(t.words[32]==='5' && t.words[0]==='2' && t.words[5]==='3' && t.words[12]==='4','word counts (St1 2, St6 3, St13 4, St33 mix 5)');
  const draw = await p.evaluate(()=>WP.STAGES.map(st=>{ let bad=0; for(let i=0;i<150;i++){ const w=WP.drawWords(st,[]); const tot=w.reduce((a,x)=>a+WP.partsOf(x),0); if(w.length!==st.words||new Set(w).size!==w.length||tot<st.band[0]||tot>st.band[1]) bad++; if(st.words===5&&!w.some(x=>x.length<=4)) bad++; } return {id:st.id,bad}; }));
  ok(draw.every(d=>d.bad===0),'150 draws per stage: right word count, distinct, parts within band, mix stages include a short word'+(draw.filter(d=>d.bad).map(d=>' St'+d.id).join('')));
  const nm = await p.evaluate(()=>[1,2,3,4,5,6,7,8,9,10].map(k=>WP.mapart.areaName(k)).join(','));
  ok(nm==='もじのまち,もじのもり,もじのうみ,もじのそら,もじのおか,もじのあき,もじのゆき,もじのはな,もじのほし,もじのにじ','area names for all 10 areas: '+nm);
  ok(await p.evaluate(()=>document.title)==='Alphasnap! - Alphabet Puzzle','page title is Alphasnap! - Alphabet Puzzle');
  // ⭐
  const sb = await p.evaluate(()=>{ const s=WP.STAGES[24]; return [WP.starsFor(s,39),WP.starsFor(s,39.01),WP.starsFor(s,51),WP.starsFor(s,51.01)]; });
  ok(sb.join()==='3,2,2,1','stars: 3 at >=35% left, 2 at >=15% left (stage 25, 60s): '+sb);
  // 無料版の壁
  await p.evaluate(()=>{ for(let i=1;i<=25;i++) WP.progress.setStars(i,3); });
  let w = await p.evaluate(()=>({u25:WP.progress.unlocked(25), r26:WP.progress.reached(26), u26:WP.progress.unlocked(26), pw:WP.progress.paywalled(26), pw25:WP.progress.paywalled(25), v:Object.keys(JSON.parse(localStorage.getItem('wp.progress.v2')||'{}')).length}));
  ok(w.u25 && w.r26 && !w.u26 && w.pw && !w.pw25,'free until stage 25: stage 26 is reached but locked behind the paywall');
  await p.evaluate(()=>{ WP.flow.goSelect(); WP.map.view(6); }); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>WP.map.state().area)===6,'area 6 can be viewed after clearing stage 25');
  await p.evaluate(()=>WP.map.tapNode(26)); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>!document.querySelector('#paywall').hidden),'tapping stage 26 shows the paywall card');
  await p.screenshot({path:'/tmp/claude-0/scratch/paywall.png'});
  await p.evaluate(()=>document.querySelector('#paywall [data-pw="close"]').click());
  ok(await p.evaluate(()=>document.querySelector('#paywall').hidden),'the paywall card closes');
  await p.evaluate(()=>WP.progress.setPaid(true));
  ok(await p.evaluate(()=>WP.progress.unlocked(26)&&!WP.progress.paywalled(40)),'after wp.paid=1 stage 26 opens');
  await p.evaluate(()=>WP.progress.setPaid(false));
  // 似た形のお邪魔: ○なら、使っている型に似た型を選ぶ。○でなければ、避ける
  const sim = await p.evaluate(()=>{ const SIM={I:['L','J'],C:['D','J','O'],V:['L'],L:['F','J','I'],D:['C','O','P'],O:['C','D'],P:['D','F','C'],F:['L','P'],J:['C','L','I']};
    function run(similar){ let near=0,tot=0; WP.flow.freePlay(); ['HOUSE','MOUSE','HORSE','TABLE','BIRD','FISH','GRAPE','LEMON'].forEach(w=>{ for(let i=0;i<15;i++){ WP.game.show(w,{animate:false,decoys:3,similar}); const d=WP.game.debug(); const used=new Set(d.slots.map(s=>s.type)); const nb=new Set(); used.forEach(u=>(SIM[u]||[]).forEach(x=>nb.add(x)));
      d.pieces.filter(x=>x.decoy).forEach(x=>{ tot++; if(nb.has(x.type)) near++; }); } }); return near/tot; }
    return {on:run(true), off:run(false)}; });
  ok(sim.on>0.9 && sim.off<sim.on,'similar-shape decoys: '+(sim.on*100).toFixed(0)+'% near-types when on vs '+(sim.off*100).toFixed(0)+'% when off');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
