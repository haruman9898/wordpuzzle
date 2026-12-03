// ずかんのタブ: 指で横にスワイプして、「しぜん」より右のタブも見られる・選べる（実機の touchmove 抑止に引っかからない）
const {chromium} = require('playwright');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:393,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.map3d','0'); localStorage.setItem('wp.tut','1'); }catch(e){} });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(500);
  await p.click('#btnTitleBook'); await p.waitForTimeout(600);
  const before = await p.evaluate(()=>{ const t=document.querySelector('#bookTabs'); return {sw:t.scrollWidth,cw:t.clientWidth,sl:t.scrollLeft}; });
  ok(before.sw>before.cw,'the tab strip is wider than the screen (scrollWidth '+before.sw+' > '+before.cw+')');
  // 本物のスワイプ（CDP のタッチ）
  const cdp = await ctx.newCDPSession(p);
  const box = await p.evaluate(()=>{ const r=document.querySelector('#bookTabs').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; });
  const y = box.y + box.h/2;
  async function touch(type,x){ await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]}); }
  for (let k=0;k<2;k++){ await touch('touchStart',box.x+box.w-30);
    for(let i=1;i<=12;i++){ await touch('touchMove',box.x+box.w-30-i*22); await p.waitForTimeout(16); }
    await touch('touchEnd',0); await p.waitForTimeout(700); }
  const after = await p.evaluate(()=>document.querySelector('#bookTabs').scrollLeft);
  ok(after>40,'swiping the tabs with a finger scrolls them (scrollLeft '+before.sl+' -> '+after+')');
  // 右端のタブを、タップして選べる
  const last = await p.evaluate(()=>{ const t=[...document.querySelectorAll('#bookTabs .tab')]; const l=t[t.length-1]; const r=l.getBoundingClientRect(); return {id:l.getAttribute('data-c'),x:r.x+r.width/2,y:r.y+r.height/2,vis:r.right<=innerWidth+1&&r.left>=0}; });
  ok(last.vis,'the last tab ('+last.id+') is now fully visible');
  await p.touchscreen.tap(last.x,last.y); await p.waitForTimeout(400);
  ok(await p.evaluate((id)=>document.querySelector('#bookTabs .tab.on').getAttribute('data-c')===id,last.id),'tapping the last tab selects it');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await p.screenshot({path:'/tmp/claude-0/scratch/booktabs.png'});
  await b.close();
})();
