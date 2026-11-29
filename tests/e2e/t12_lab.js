// 軽量化と、性能の切り分け用の設定（演出・影と傾き・スライド・絵の弾け・背景・リバーブ）
const {launch,state,fitOne,drag} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
async function waitState(p, want, ms=9000){ const t=Date.now(); while(Date.now()-t<ms){ if(await p.evaluate(()=>WP.flow.state())===want) return true; await p.waitForTimeout(60);} return false; }
async function completeWord(p){ let n=0; while(n++<30){ const st=await state(p); if(!st.slots||st.slots.every(s=>s.filled)) break; await fitOne(p); } }
(async()=>{
  const {b,p,errs} = await launch(393,700);
  await p.addInitScript(()=>{ localStorage.setItem('wp.tut','1'); localStorage.setItem('wp.unlockAll','1'); localStorage.setItem('wp.dev','1');
    // 古い保存値（振動の実験を「オン」にしていた）は、引き継がれない
    localStorage.setItem('wp.settings.v1', JSON.stringify({HAPTIC_ON_GRAB:true})); });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(400);
  const d = await p.evaluate(()=>({g:WP.cfg.HAPTIC_ON_GRAB, h:WP.cfg.HAPTICS_IOS, fx:WP.cfg.FX, pf:WP.cfg.PIECE_FX, sl:WP.cfg.SLIDE, pp:WP.cfg.PIC_POP, bg:WP.cfg.BG_FLAT, rv:WP.cfg.REVERB}));
  ok(d.g===false && d.h===false && d.fx && d.pf && d.sl && d.pp && !d.bg && d.rv,'defaults: haptic experiments off, everything else on; old saved settings are ignored ('+JSON.stringify(d)+')');

  // タイマー表示: バーは幅ではなく transform、文字は 0.1 秒ごとにしか変わらない
  await p.evaluate(()=>WP.flow.startStage(2)); ok(await waitState(p,'play'),'stage 2 starts');
  await p.evaluate(()=>{ window.__mut=0; new MutationObserver(m=>{ window.__mut+=m.length; }).observe(document.querySelector('#secs'),{childList:true,characterData:true,subtree:true}); });
  const w0 = await p.evaluate(()=>document.querySelector('#barFill').style.width);
  const t0 = await p.evaluate(()=>document.querySelector('#barFill').style.transform);
  await p.waitForTimeout(1500);
  const t1 = await p.evaluate(()=>document.querySelector('#barFill').style.transform), mut = await p.evaluate(()=>window.__mut), w1 = await p.evaluate(()=>document.querySelector('#barFill').style.width);
  ok(/scaleX/.test(t1) && t0!==t1 && w0===w1,'timer bar moves by transform (no width/layout change): '+t0+' -> '+t1);
  ok(mut>=10 && mut<=20,'timer text is rewritten only when the 0.1s digit changes ('+mut+' writes in 1.5s, not ~90)');
  await p.waitForTimeout(100);

  // 計測に、JS の時間と移動処理の時間が入る
  await completeWord(p); await p.waitForTimeout(300);
  const e1 = await p.evaluate(()=>WP.log.entries[0]);
  ok(e1.perfPlay && e1.perfPlay.js>=0 && e1.perfPlay.jsMax>=e1.perfPlay.js && e1.perfPlay.mv>=0 && 'mvMax' in e1.perfPlay,'perf records split JS time and drag-handler time ('+JSON.stringify(e1.perfPlay)+')');
  await waitState(p,'play',9000); await p.waitForTimeout(200);
  const rec = await p.evaluate(()=>JSON.parse(localStorage.getItem('wp.perf.v1')).slice(-1)[0]);
  ok(rec && rec.vv>0 && rec.w>0,'saved records include the viewport zoom (visualViewport scale = '+(rec&&rec.vv)+')');
  ok(/拡大率/.test(await p.evaluate(()=>WP.perfRecords().slice(-1)[0])) && /JS平均/.test(await p.evaluate(()=>WP.logText())),'the log shows JS time and zoom');

  // 切り分け: 全部オフ（最軽量）
  await p.evaluate(()=>{ WP.flow.goTitle(); }); await p.click('#btnTitleDev'); await p.waitForTimeout(100);
  await p.click('#devLabLight'); await p.waitForTimeout(100);
  const light = await p.evaluate(()=>({fx:WP.cfg.FX, pf:WP.cfg.PIECE_FX, sl:WP.cfg.SLIDE, pp:WP.cfg.PIC_POP, bg:WP.cfg.BG_FLAT, rv:WP.cfg.REVERB, bgm:WP.cfg.BGM, hl:document.documentElement.className, bgimg:getComputedStyle(document.body).backgroundImage}));
  ok(!light.fx && !light.pf && !light.sl && !light.pp && light.bg && !light.rv && !light.bgm && /noslide/.test(light.hl) && /flatbg/.test(light.hl) && light.bgimg==='none','"lightest" turns everything off and the background goes flat ('+light.hl+')');
  await p.click('#devClose');
  // 軽量でも普通に遊べる: コインは降らせずにすぐ入る・パーツは影も傾きもなし・絵は出ない
  const c0 = await p.evaluate(()=>WP.fx.coinTotal());
  await p.evaluate(()=>WP.flow.startStage(2)); ok(await waitState(p,'play'),'stage 2 starts in lightest mode');
  const st = await state(p); const pc = st.pieces.find(x=>!x.decoy), sl = st.slots.filter(s=>s.type===pc.type)[0];
  await p.evaluate(()=>{});
  const o = await p.evaluate(()=>document.querySelector('#stage').getBoundingClientRect());
  await p.mouse.move(o.left+pc.x,o.top+pc.y); await p.mouse.down(); await p.mouse.move(o.left+pc.x+80,o.top+pc.y-30,{steps:5});
  const dragFx = await p.evaluate(()=>({lifted:!!document.querySelector('#board .piece.lifted'), rot:[...document.querySelectorAll('#board .piece > g')].some(g=>g.getAttribute('transform'))}));
  await p.mouse.up();
  ok(!dragFx.lifted && !dragFx.rot,'no shadow and no tilt while dragging in lightest mode');
  await completeWord(p); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>WP.fx.coinTotal())>c0 && await p.evaluate(()=>WP.fx.active())===0,'coins are added immediately with no flying coins or sparks');
  ok(await p.evaluate(()=>document.querySelector('#wordPic').hidden),'no illustration pop in lightest mode');
  ok(await waitState(p,'play',9000),'the next word still starts (no slide)');
  // 元に戻す
  await p.click('#gear'); await p.click('#devLabFull'); await p.waitForTimeout(100);
  const full = await p.evaluate(()=>({fx:WP.cfg.FX, sl:WP.cfg.SLIDE, bg:WP.cfg.BG_FLAT, hl:document.documentElement.className}));
  ok(full.fx && full.sl && !full.bg && !/flatbg|noslide/.test(full.hl),'"full" turns everything back on');
  console.log('errors',errs); await b.close();
})();
