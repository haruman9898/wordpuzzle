// ステージ選択マップ: タップ → 歩く → 吹き出し → 開始 / 鍵のます / クリア後に次のますへ歩く / エリア移動 / 位置の保存 / ◀ ▶
const {launch,state,fitOne} = require('./lib.js');
const OUT = process.env.OUT || '/tmp', BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const ms = p => p.evaluate(()=>WP.map.state());
async function idle(p, t=9000){ const s=Date.now(); while(Date.now()-s<t){ const m=await ms(p); if(!m.busy&&!m.walking) return true; await p.waitForTimeout(60);} return false; }
async function waitState(p, want, t=9000){ const s=Date.now(); while(Date.now()-s<t){ if(await p.evaluate(()=>WP.flow.state())===want) return true; await p.waitForTimeout(60);} return false; }
// SVG の中のますを、本当にクリックする（画面の座標で）
async function clickNode(p,id){ const b=await p.evaluate(i=>{ const r=document.querySelector('#mapSvg [data-node="'+i+'"] .mrim, #mapSvg [data-node="'+i+'"]').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; },id); await p.mouse.click(b.x,b.y); }
(async()=>{
  const {b,p,errs} = await launch(393,700);
  await p.goto(BASE+'/index.html?dev=1'); await p.waitForTimeout(400);
  await p.evaluate(()=>{ WP.store.set('wp.tut','1'); WP.progress.clear(); WP.store.set('wp.map.v1','{}'); });
  await p.reload(); await p.waitForTimeout(400);

  // 1) 初めて: 主人公はステージ1に立ち、吹き出しが出ている
  await p.click('#btnPlay'); await p.waitForTimeout(300);
  let m = await ms(p);
  ok(m.area===1 && m.at===1 && m.heroVisible && m.bubble===1,'first visit: hero on stage 1 with the 「あそぶ」 bubble');
  await p.screenshot({path:OUT+'/m_first.png'});

  // 2) 鍵のます（ステージ3）をタップ → 揺れて、動かない
  await clickNode(p,3); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>document.querySelector('#mapSvg [data-node="3"]').classList.contains('shake')),'tapping a locked node shakes it');
  m = await ms(p); ok(m.at===1 && !m.walking,'hero stays put');

  // 3) ステージ1 をはじめる（吹き出しをタップ）→ クリア → 「マップへ」→ 主人公がステージ2へ歩く
  await p.evaluate(()=>{ const b=document.querySelector('#mapBubble [data-start]'); b.dispatchEvent(new MouseEvent('click',{bubbles:true})); });
  ok(await waitState(p,'play',9000),'tapping the bubble starts stage 1');
  let n=0; while(n++<40){ const s=await state(p); if(!s.slots) break; if((await p.evaluate(()=>WP.flow.state()))==='result') break; if(s.slots.every(x=>x.filled)){ await p.waitForTimeout(500); continue; } await fitOne(p); }
  ok(await waitState(p,'result',15000),'stage 1 cleared');
  ok(await p.evaluate(()=>document.querySelector('#btnNext').textContent)==='マップへ' && await p.evaluate(()=>document.querySelector('#btnToSelect').hidden),'result: 「マップへ」 replaces 「次のステージ」');
  await p.click('#btnNext'); await p.waitForTimeout(300);
  m = await ms(p);
  ok(await p.evaluate(()=>WP.flow.state())==='select' && (m.busy||m.walking||m.at===2),'back on the map; hero heads for stage 2');
  ok(await idle(p),'walk finishes');
  m = await ms(p); ok(m.at===2 && m.bubble===2,'hero stands on stage 2 with a bubble ('+JSON.stringify(m)+')');
  await p.screenshot({path:OUT+'/m_stage2.png'});

  // 4) 歩く: 開いているステージ2 から、クリア済みのステージ1 へ、タップで戻る
  await clickNode(p,1); await p.waitForTimeout(150);
  ok((await ms(p)).walking || (await ms(p)).busy,'tapping another open node makes the hero walk');
  await idle(p); m=await ms(p); ok(m.at===1 && m.bubble===1,'arrived at stage 1 (replay)');

  // 5) エリア移動: ステージ5 を初めてクリア → ゲートをくぐって、エリア2 の入口から、ステージ6 へ
  await p.evaluate(()=>{ [1,2,3,4,5].forEach(i=>WP.progress.setStars(i,3)); WP.flow.goSelect({from:5, first:true}); });
  await p.waitForTimeout(600);
  ok((await ms(p)).busy,'area change starts (busy)');
  const t0=Date.now(); while(Date.now()-t0<9000){ m=await ms(p); if(m.area===2) break; await p.waitForTimeout(80); }
  ok(m.area===2,'screen switched to area 2');
  await p.waitForTimeout(500); await p.screenshot({path:OUT+'/m_area2_in.png'});
  ok(await idle(p,9000),'hero finishes walking in area 2');
  m=await ms(p); ok(m.area===2 && m.at===6 && m.bubble===6,'hero on stage 6 (first node of area 2) with a bubble');
  ok(await p.evaluate(()=>document.querySelector('#mapAreaName').textContent)==='もじのもり','area 2 is もじのもり');
  await p.screenshot({path:OUT+'/m_area2.png'});

  // 6) 位置の保存
  await p.reload(); await p.waitForTimeout(400); await p.click('#btnPlay'); await p.waitForTimeout(300);
  m=await ms(p); ok(m.area===2 && m.at===6 && m.heroVisible,'position survives a reload (area 2, stage 6)');

  // 7) ◀ ▶ でエリア1 を見る。主人公はいない。クリア済みのますをタップ → 主人公が、ぽんと現れる
  await p.click('#mapPrev'); await p.waitForTimeout(200);
  m=await ms(p); ok(m.area===1 && !m.heroVisible,'◀ shows area 1 without the hero');
  ok(await p.evaluate(()=>document.querySelector('#mapPrev').disabled),'◀ is disabled on area 1');
  await clickNode(p,3); await idle(p);
  m=await ms(p); ok(m.at===3 && m.heroVisible && m.bubble===3,'tapping a cleared node in another area brings the hero there');
  await p.click('#mapNext'); await p.waitForTimeout(200);
  ok((await ms(p)).area===2,'▶ goes to area 2');
  ok(await p.evaluate(()=>document.querySelector('#mapNext').disabled),'▶ is disabled while area 3 is still closed');

  // 8) 高い画面でも、ゲートと吹き出しが、上のバーに隠れない
  for (const [w,h] of [[393,641],[430,932]]) {
    await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(250);
    await p.evaluate(()=>{ WP.progress.setStars(10,3); WP.flow.goSelect(); WP.map.view(1); });
    await p.waitForTimeout(300);
    const r = await p.evaluate(()=>{ const g=document.querySelector('#mapSvg [data-node="5"]').getBoundingClientRect(), top=document.querySelector('#mapTop').getBoundingClientRect(), n1=document.querySelector('#mapSvg [data-node="1"]').getBoundingClientRect(), bot=document.querySelector('#mapBottom').getBoundingClientRect(); return {gateTop:g.top, barBottom:top.bottom, n1bottom:n1.bottom, btnTop:bot.top}; });
    ok(r.gateTop>=r.barBottom-2 && r.n1bottom<=r.btnTop+6,'viewport '+w+'x'+h+': gate is below the top bar and node 1 is above the buttons ('+JSON.stringify(r)+')');
    await p.screenshot({path:OUT+'/m_'+w+'x'+h+'.png'});
  }
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
