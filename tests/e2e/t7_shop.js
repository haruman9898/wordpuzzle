// 着せ替え（文字の色。背景の着せ替えは廃止）と、エリア別のプレイ画面の背景、?dev=1 の切り替え
const {launch,state,fitOne} = require('./lib.js');
const OUT = process.env.OUT || '/tmp', BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const shown = (p,sel) => p.evaluate(s=>{const e=document.querySelector(s); return !!e && getComputedStyle(e).display!=='none';}, sel);
const css = (p,v) => p.evaluate(v=>document.documentElement.style.getPropertyValue(v).trim(), v);
const coins = p => p.evaluate(()=>WP.fx.coinTotal());
const actText = p => p.evaluate(()=>({t:document.querySelector('#btnShopAct').textContent, d:document.querySelector('#btnShopAct').disabled, m:document.querySelector('#shopMsg').textContent}));
(async()=>{
  let {b,p,errs} = await launch(393,760);
  // ---- 開発用の表示: 通常は出ない / ?dev=1 で出る・保存される / ?dev=0 で消える ----
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(300);
  ok(!(await shown(p,'#gear')) && !(await shown(p,'#diag')) && !(await shown(p,'#btnTitleDev')),'dev UI is hidden by default');
  await p.goto(BASE+'/index.html?dev=1'); await p.waitForTimeout(300);
  ok(await shown(p,'#btnTitleDev'),'?dev=1 shows the dev UI');
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(300);
  ok(await shown(p,'#btnTitleDev'),'the flag is remembered on the next visit');
  await p.goto(BASE+'/index.html?dev=0'); await p.waitForTimeout(300);
  ok(!(await shown(p,'#btnTitleDev')),'?dev=0 hides it again');

  // ---- 着せ替え ----
  await p.goto(BASE+'/index.html?dev=1'); await p.waitForTimeout(300);
  await p.evaluate(()=>{ WP.shop.reset(); WP.fx.resetCoins(); WP.fx.addCoins(1000); });
  await p.click('#btnTitleShop'); await p.waitForTimeout(200);
  ok(await p.evaluate(()=>WP.flow.state())==='shop','shop opens from the title');
  ok(await p.evaluate(()=>document.querySelectorAll('#shopList .shopitem').length)===5,'5 color sets listed (the background tab is gone)');
  ok(await p.evaluate(()=>!document.querySelector('#tabBg') && !document.querySelector('#tabPal')),'no background / color tabs in the shop');
  let a = await actText(p); ok(a.d && a.t.includes('つかっている'),'default color set is equipped (button disabled)');
  await p.screenshot({path:OUT+'/h2_shop_pal.png'});
  await p.click('.shopitem[data-id="pop"]'); a = await actText(p);
  ok(!a.d && a.t.includes('500'),'pop costs 500 and can be bought ('+a.t+')');
  await p.click('#btnShopAct'); await p.waitForTimeout(150);
  ok(await p.evaluate(()=>WP.COLORS.I)==='#ff3b3b','pop colors applied');
  ok(await coins(p)===500,'500 coins spent (500 left)');
  { const pr = await p.evaluate(()=>WP.shop.items && 0); const prices = await p.evaluate(()=>[...document.querySelectorAll('#shopList .shopitem')].map(e=>e.textContent.replace(/\s+/g,' ')).join(' | ')); ok(/300/.test(prices)&&/800/.test(prices)&&/1200/.test(prices),'prices shown: pastel 300 / pop 500 / blue-grey 800 / neon 1200 ('+prices+')'); }
  // 前に保存した背景の選択は、使わない
  await p.evaluate(()=>{ WP.store.set('wp.shop.v1', JSON.stringify({own:{bg:['cream','night'],pal:['standard','pop']},eq:{bg:'night',pal:'pop'}})); });
  await p.reload(); await p.waitForTimeout(400);
  ok((await p.evaluate(()=>WP.shop.state().eq.bg))==='cream' && !(await p.evaluate(()=>document.documentElement.style.getPropertyValue('--bg1')==='#1b2240')),'an old saved background (night) is ignored');
  await p.evaluate(()=>{ WP.shop.reset(); WP.fx.resetCoins(); WP.fx.addCoins(100); WP.store.set('wp.shop.v1', JSON.stringify({own:{pal:['standard','pop']},eq:{pal:'pop'}})); });
  await p.reload(); await p.waitForTimeout(400);
  await p.evaluate(()=>{ WP.fx.resetCoins(); WP.fx.addCoins(20); });

  // 再読み込みしても残る
  await p.reload(); await p.waitForTimeout(400);
  ok((await p.evaluate(()=>WP.shop.state().eq.pal))==='pop' && await p.evaluate(()=>WP.COLORS.D)==='#2f6bff','equipped colors survive a reload');
  ok(await coins(p)===20,'coin balance survives a reload');

  // ゲーム中に反映される（枠の色・パーツの色）
  await p.evaluate(()=>{ WP.store.set('wp.tut','1'); WP.flow.freePlay(); WP.game.newWord('IT'); });
  await p.waitForTimeout(250);
  const col = await p.evaluate(()=>{ const f=document.querySelector('#board .fill'); const pc=document.querySelector('#board .pp'); return [f.getAttribute('stroke'), pc.getAttribute('stroke')]; });
  ok(Object.values({a:'#ff3b3b',b:'#2f6bff',c:'#ffd400',d:'#00c2d1',e:'#3ddc4a',f:'#e6199a',g:'#8a2be2',h:'#ff8a00',i:'#00a86b'}).includes(col[0]) && col[0]===col[0] && /^#/.test(col[1]),'game uses the equipped color set ('+col+')');
  let n=0; while(await fitOne(p)&&n++<6){} await p.waitForTimeout(200);
  ok((await state(p)).slots.every(s=>s.filled),'can play normally with the new colors');

  // エリアで、プレイ画面の背景と、文字の色の調整が変わる
  await p.evaluate(()=>{ WP.store.set('wp.unlockAll','1'); WP.flow.goTitle(); });
  await p.evaluate(()=>{ WP.shop.reset(); WP.map.start(1); }); await p.waitForTimeout(2300);
  ok(await p.evaluate(()=>document.documentElement.getAttribute('data-area'))==='1' && await p.evaluate(()=>WP.shop.area())==='area1','stage 1 uses the area 1 background');
  const i1 = await p.evaluate(()=>WP.COLORS.I);
  await p.screenshot({path:OUT+'/h6_area1_play.png'});
  await p.evaluate(()=>{ WP.flow.goTitle(); WP.map.start(6); }); await p.waitForTimeout(2300);
  ok(await p.evaluate(()=>document.documentElement.getAttribute('data-area'))==='2' && await p.evaluate(()=>WP.shop.area())==='area2','stage 6 uses the area 2 background');
  const i2 = await p.evaluate(()=>WP.COLORS.I);
  ok(i1==='#e4572e' && i2!==i1,'colors are fitted to the dark area 2 background ('+i1+' -> '+i2+')');
  await p.screenshot({path:OUT+'/h7_area2_play.png'});
  await p.evaluate(()=>{ WP.flow.goTitle(); WP.map.start(1); }); await p.waitForTimeout(2300);
  ok(await p.evaluate(()=>WP.COLORS.I)==='#e4572e','going back to area 1 restores the base colors');
  console.log('errors',errs); await b.close();
})();
