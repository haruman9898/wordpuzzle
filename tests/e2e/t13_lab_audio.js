// 「最軽量」が本当に、音の処理・全画面の canvas・文字枠のカードを止めていること（切り分けの結果を読み違えないため）
const {launch} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
async function waitState(p, want, ms=9000){ const t=Date.now(); while(Date.now()-t<ms){ if(await p.evaluate(()=>WP.flow.state())===want) return true; await p.waitForTimeout(60);} return false; }
const osc = async (p, ms) => { const a = await p.evaluate(()=>window.__osc); await p.waitForTimeout(ms); return (await p.evaluate(()=>window.__osc)) - a; };
(async()=>{
  const {b,p,errs} = await launch(393,700);
  await p.addInitScript(()=>{ localStorage.setItem('wp.tut','1'); localStorage.setItem('wp.unlockAll','1'); localStorage.setItem('wp.dev','1');
    window.__osc=0; const AC=window.AudioContext||window.webkitAudioContext; if(AC){ const o=AC.prototype.createOscillator; AC.prototype.createOscillator=function(){ window.__osc++; return o.apply(this,arguments); }; } });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(400);
  await p.click('#btnPlay'); await p.waitForTimeout(100);                       // ボタンの操作で、音を起動する
  await p.evaluate(()=>WP.audio.unlock());
  await p.click('.cardbtn[data-id="2"]'); ok(await waitState(p,'play'),'stage 2 starts');
  await p.waitForTimeout(500);
  const n0 = await osc(p, 2000);
  ok(n0>=3,'with everything on, the BGM keeps creating oscillators ('+n0+' in 2s)');

  // 最軽量
  await p.click('#gear'); await p.click('#devLabLight'); await p.waitForTimeout(150); await p.click('#devClose'); await p.click('#btnResume'); await p.waitForTimeout(400);
  const lightFlags = await p.evaluate(()=>({fx:document.querySelector('#fx').style.display, card:!!document.querySelector('#board .wcard'), silent:WP.audio.silentPaused(), st:WP.audio.state()}));
  ok(lightFlags.fx==='none','lightest: the full-screen #fx canvas is hidden');
  ok(!lightFlags.card,'lightest: the word card is not drawn');
  ok(lightFlags.silent,'lightest: the silent <audio> loop is paused');
  ok(lightFlags.st==='suspended','lightest: the AudioContext is suspended ('+lightFlags.st+')');
  const n1 = await osc(p, 2000);
  ok(n1===0,'lightest: no oscillators are created while playing ('+n1+' in 2s)');
  // BGM だけオフでも、音のもとを作らない
  await p.click('#gear'); await p.click('#devLabFull'); await p.waitForTimeout(150);
  await p.evaluate(()=>{ WP.cfg.BGM=false; WP.audio.bgmRefresh(); }); await p.click('#devClose'); await p.click('#btnResume'); await p.waitForTimeout(500);
  const n2 = await osc(p, 2000);
  ok(n2===0,'BGM off alone also stops creating oscillators ('+n2+' in 2s)');

  // 元に戻す
  await p.click('#gear'); await p.click('#devLabFull'); await p.waitForTimeout(150); await p.click('#devClose'); await p.click('#btnResume'); await p.waitForTimeout(600);
  const back = await p.evaluate(()=>({fx:document.querySelector('#fx').style.display, card:!!document.querySelector('#board .wcard'), st:WP.audio.state()}));
  ok(back.fx==='' && back.card && back.st==='running','back to full: canvas shown, card drawn, AudioContext running ('+JSON.stringify(back)+')');
  const n3 = await osc(p, 2000);
  ok(n3>=3,'back to full: the BGM creates oscillators again, without a burst of catch-up notes ('+n3+' in 2s)');
  console.log('errors',errs); await b.close();
})();
