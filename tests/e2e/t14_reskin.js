// 残りのパーツの形を、空いた枠の形に合わせる（RESKIN）。オフにすると従来どおり。
const {launch,state,drag} = require('./lib.js');
const BASE = process.env.URL||'http://localhost:8123';
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
// 型ごとに、残りのパーツの形 = 空いている枠の形（同じ集まり）になっているか。違う型を返す
const INV = ()=>{ const d=WP.game.debug(); const types=[...new Set(d.slots.map(s=>s.type))]; const bad=[];
  types.forEach(t=>{ const sd=d.slots.filter(s=>s.type===t&&!s.filled).map(s=>s.d).sort().join('|'); const pd=d.pieces.filter(p=>p.type===t&&!p.locked&&!p.decoy).map(p=>p.d).sort().join('|'); if(sd!==pd) bad.push(t); }); return bad; };
const GEOM = ()=>{ const d=WP.game.debug(); const ps=d.pieces.filter(p=>!p.locked); let ov=0, oob=0;
  for(let i=0;i<ps.length;i++){ const A=ps[i]; if(A.hx-A.w/2<-1||A.hx+A.w/2>d.W+1||A.hy+A.h/2>d.H+1||A.hy-A.h/2<0) oob++;
    for(let j=i+1;j<ps.length;j++){ const B=ps[j]; if(Math.abs(A.hx-B.hx)<(A.w+B.w)/2 && Math.abs(A.hy-B.hy)<(A.h+B.h)/2) ov++; } } return {ov,oob}; };
// ピース pi を、枠 si へ（指は枠の中心の45px下）
async function place(p, piece, slot){ await drag(p,{x:piece.x,y:piece.y},{x:slot.x,y:slot.y+45}); await p.waitForTimeout(120); }
(async()=>{
  const {b,p,errs} = await launch(393,700);
  await p.addInitScript(()=>{ localStorage.setItem('wp.tut','1'); localStorage.setItem('wp.dev','1'); });
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>WP.cfg.RESKIN)===true,'RESKIN is on by default');
  await p.evaluate(()=>{ WP.flow.freePlay(); WP.game.newWord('CAT'); }); await p.waitForTimeout(250);

  // 1) T の縦棒用の I を、A の横棒の枠に使う → 残りの I は、空いた枠の形になる
  let st = await state(p);
  const iSlots = st.slots.map((s,i)=>({...s,i})).filter(s=>s.type==='I'); // A の横棒, T の横棒, T の縦棒
  const stemSlot = iSlots[2], crossSlot = iSlots[0];
  const stemPiece = st.pieces.find(x=>x.type==='I' && x.d===stemSlot.d);
  await place(p, stemPiece, crossSlot);
  st = await state(p);
  ok(st.slots[crossSlot.i].filled,'a piece shaped for another slot locks into the crossbar slot (same-type swap)');
  ok(await p.evaluate(INV)=='' ,'RESKIN on: the remaining I pieces exactly match the empty I slots');
  const g1 = await p.evaluate(GEOM); ok(g1.ov===0 && g1.oob===0,'re-skinned pieces stay inside the pool and do not overlap ('+JSON.stringify(g1)+')');

  // 2) オフにすると、従来どおり（残りのパーツは、埋まった枠の形のまま）
  await p.evaluate(()=>{ WP.cfg.RESKIN=false; WP.game.newWord('CAT'); }); await p.waitForTimeout(250);
  st = await state(p);
  const is2 = st.slots.map((s,i)=>({...s,i})).filter(s=>s.type==='I');
  await place(p, st.pieces.find(x=>x.type==='I' && x.d===is2[2].d), is2[0]);
  ok((await p.evaluate(INV)).includes('I'),'RESKIN off: the leftover piece keeps the shape of the filled slot (old behavior)');
  // 開発メニューで、すぐオンに切り替えると、その場で形が合う
  await p.evaluate(()=>{ WP.flow.goTitle(); }); await p.click('#btnTitleDev'); await p.waitForTimeout(100);
  await p.check('#devReskin'); await p.waitForTimeout(100); await p.click('#devClose');
  ok(await p.evaluate(()=>WP.cfg.RESKIN)===true,'the dev-menu switch turns it back on');

  // 3) お邪魔パーツは、そのまま。形が変わるのは、本物のパーツだけ
  await p.evaluate(()=>{ WP.cfg.RESKIN=true; WP.flow.freePlay(); WP.game.show('MOON',{animate:false,decoys:2}); }); await p.waitForTimeout(250);
  st = await state(p);
  const decoysBefore = st.pieces.filter(x=>x.decoy).map(x=>x.d).sort().join('|');
  const iS = st.slots.map((s,i)=>({...s,i})).filter(s=>s.type==='I');
  const pcs = st.pieces.filter(x=>x.type==='I' && !x.decoy);
  const target = iS.find(s=>s.d!==pcs[0].d); // 先頭のパーツの元の枠とは、別の枠
  await place(p, pcs[0], target);
  const st3 = await state(p);
  ok(st3.pieces.filter(x=>x.decoy).map(x=>x.d).sort().join('|')===decoysBefore,'decoys keep their shapes');
  ok((await p.evaluate(INV)).length===0,'invariant holds with decoys present');

  // 4) 標準形（canonical）では、何も変わらない
  await p.evaluate(()=>{ WP.cfg.POOL_ORIENTATION='canonical'; WP.game.newWord('CAT'); }); await p.waitForTimeout(250);
  st = await state(p);
  const canon0 = st.pieces.filter(x=>x.type==='I').map(x=>x.d).sort().join('|');
  const is4 = st.slots.map((s,i)=>({...s,i})).filter(s=>s.type==='I');
  await place(p, st.pieces.find(x=>x.type==='I'), is4[2]);
  st = await state(p);
  ok(st.pieces.filter(x=>x.type==='I' && !x.locked).every(x=>/^M30 20 V80$/.test(x.d)),'canonical mode: pieces stay in the standard shape');
  await p.evaluate(()=>{ WP.cfg.POOL_ORIENTATION='matched'; });

  // 5) いろいろな単語で、わざと「元の枠とは別の枠」に、順番を変えて置き続けても、毎回そろう
  const words = ['CAT','BIRD','MILK','FISH','MOON','APPLE','PIZZA','HOUSE','TRAIN','WATER'];
  const out = await (async()=>{
    const r={bad:0,ov:0,oob:0,locks:0,stuck:0};
    for (const w of words) {
      await p.evaluate(w=>{ WP.game.show(w,{animate:false,decoys:w.length>=5?3:2}); },w); await p.waitForTimeout(200);
      for (let k=0;k<20;k++) {
        const s = await state(p); const left = s.slots.map((x,i)=>({...x,i})).filter(x=>!x.filled);
        if (!left.length) break;
        // 空いている枠のうち、いちばん後ろの枠を選び、同じ型のパーツのうち「その枠の形ではないもの」を優先して置く
        const slot = left[left.length-1];
        const cands = s.pieces.filter(x=>!x.locked && !x.decoy && x.type===slot.type);
        const piece = cands.find(x=>x.d!==slot.d) || cands[0];
        if (!piece) { r.stuck++; break; }
        await place(p, piece, slot); r.locks++;
        r.bad += (await p.evaluate(INV)).length; const g=await p.evaluate(GEOM); r.ov+=g.ov; r.oob+=g.oob;
      }
    }
    return r; })();
  ok(out.bad===0 && out.stuck===0,'invariant holds after every lock across '+words.length+' words ('+out.locks+' locks, violations '+out.bad+')');
  ok(out.oob===0,'re-skinned pieces are never outside the pool (violations '+out.oob+')');
  ok(out.ov<=3,'pieces rarely overlap after re-skinning ('+out.ov+' overlapping pairs in total)');
  // 5b) 形が変わったパーツも、一度揺れたパーツも、あとのヒントでちゃんと揺れる（アニメーションの印が残らない）
  await p.evaluate(()=>{ WP.cfg.RESKIN=true; WP.cfg.HINT_DELAY_SEC=3; WP.flow.freePlay(); WP.game.newWord('CAT'); }); await p.waitForTimeout(250);
  st = await state(p);
  const isH = st.slots.map((s,i)=>({...s,i})).filter(s=>s.type==='I');
  await place(p, st.pieces.find(x=>x.type==='I' && x.d===isH[2].d), isH[0]);              // 形が変わるパーツを作る
  st = await state(p);
  const cP = st.pieces.find(x=>x.type==='C'), vS = st.slots.find(s=>s.type==='V');
  await drag(p,{x:cP.x,y:cP.y},{x:vS.x,y:vS.y+45},{holdMs:200}); await p.waitForTimeout(700);   // C を V の枠の上で離す → 揺れる
  const noLeft = await p.evaluate(()=>[...document.querySelectorAll('#board .pinner')].filter(e=>/wobble|reskin/.test(e.getAttribute('class'))).length);
  ok(noLeft===0,'one-shot animation classes (wobble / reskin) are removed when they finish');
  await p.waitForTimeout(3600); st = await state(p);
  const hinted = st.pieces.filter(x=>x.shaking);
  ok(hinted.length===1 && hinted[0].anim==='shake','the hinted piece really plays the shake animation ('+JSON.stringify(hinted.map(x=>[x.type,x.anim]))+')');
  await p.evaluate(()=>{ WP.cfg.HINT_DELAY_SEC=5; });

  // 6) URL でも、すぐ切り替えられる（保存される）
  await p.goto(BASE+'/index.html?reskin=0'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>WP.cfg.RESKIN)===false,'?reskin=0 switches to the old behavior');
  await p.goto(BASE+'/index.html'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>WP.cfg.RESKIN)===false,'the choice is remembered on the next visit');
  await p.goto(BASE+'/index.html?reskin=1'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>WP.cfg.RESKIN)===true,'?reskin=1 switches it back on');
  console.log('errors',errs); await b.close();
})();
