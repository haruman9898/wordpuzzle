// アプリ（Capacitor）の中を模して、振動が Haptics プラグインへ、強さごとに届くことを確認
const {launch} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const {b,p,errs} = await launch(393,700);
  await p.addInitScript(()=>{ window.__h=[]; window.Capacitor={ isNativePlatform:()=>true, Plugins:{ Haptics:{ impact:o=>window.__h.push(o.style) } } }; });
  await p.goto(BASE+'/index.html?dev=1'); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>WP.hapticMode())==='native','mode is native inside the app');
  await p.evaluate(()=>{ WP.haptic('light'); WP.haptic('medium'); WP.haptic('strong'); });
  ok((await p.evaluate(()=>window.__h)).join()==='LIGHT,MEDIUM,HEAVY','light/medium/strong map to LIGHT/MEDIUM/HEAVY');
  await p.evaluate(()=>{ WP.cfg.HAPTICS=false; window.__h=[]; WP.haptic('light'); });
  ok((await p.evaluate(()=>window.__h)).length===0,'HAPTICS=false silences native haptics');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close();
})();
