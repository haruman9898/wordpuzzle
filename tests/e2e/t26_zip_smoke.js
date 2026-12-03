// 投稿用 ZIP（tools/build_zip.py）の通し確認: ZIP を作る → 別の場所（サブフォルダ）に展開 → 配信 → 遊ぶ。
// 404・CSP のブロック・外部への通信が、1件もないこと。立体マップが出て、ステージ1が遊べて、Web 版（ステージ40まで）であること
process.env.MAP3D = '1'; process.env.EDITION = 'web';   // ZIP の build.js を、そのまま使う（テスト用の app への差し替えを、しない）
const {execFileSync, spawn} = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const {launch,state,fitOne} = require('./lib.js');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{
  const root = path.join(__dirname,'..','..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(),'zipsmoke-'));
  const out = execFileSync('python3',[path.join(root,'tools','build_zip.py'),'--out',path.join(tmp,'dist')],{encoding:'utf8'});
  ok(/確認: OK/.test(out),'the ZIP builds and passes its own checks');
  const zip = fs.readdirSync(path.join(tmp,'dist')).filter(f=>f.endsWith('.zip'))[0];
  const site = path.join(tmp,'serve','alphasnap'); fs.mkdirSync(site,{recursive:true});
  execFileSync('python3',['-I','-c','import zipfile,sys;zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])',path.join(tmp,'dist',zip),site]);
  ok(fs.existsSync(path.join(site,'index.html')) && /EDITION:'web'/.test(fs.readFileSync(path.join(site,'js/build.js'),'utf8')),'index.html is at the top; the ZIP is the Web edition');
  ok(!fs.existsSync(path.join(site,'assets/map/area9')) && !fs.existsSync(path.join(site,'docs')),'area 9/10 art and internal docs are not in the Web ZIP');
  const PORT = 8217; const srv = spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:path.join(tmp,'serve'),stdio:'ignore'});
  await new Promise(r=>setTimeout(r,1200));
  const {b,ctx,p,errs} = await launch(393,760);
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('wp.map3d','1'); localStorage.setItem('wp.tut','1'); }catch(e){} });
  const bad=[], foreign=[];
  p.on('response',r=>{ if(r.status()>=400) bad.push(r.status()+' '+r.url()); });
  p.on('request',r=>{ const u=r.url(); if(!u.startsWith('http://127.0.0.1:'+PORT+'/') && !u.startsWith('data:') && !u.startsWith('blob:')) foreign.push(u); });
  try {
    await p.goto('http://127.0.0.1:'+PORT+'/alphasnap/index.html'); await p.waitForTimeout(800);
    ok(await p.evaluate(()=>document.title)==='Alphasnap! - Alphabet Puzzle' && await p.evaluate(()=>WP.EDITION)==='web' && await p.evaluate(()=>WP.MAX_STAGE)===40,'it runs from a sub-folder: title OK, Web edition, stages 1-40');
    await p.click('#btnPlay');
    const t0=Date.now(); let is3d=false; while(Date.now()-t0<120000){ is3d=await p.evaluate(()=>WP.map.state().is3d); if(is3d) break; await p.waitForTimeout(500); }
    ok(is3d,'the 3D map loads from the ZIP (no fall-back to the old map)');
    const fr = p.frames().find(f=>f.url().includes('map3d'));
    await fr.waitForFunction(()=>!document.querySelector('#bub').hidden,{timeout:40000});
    await fr.evaluate(()=>document.querySelector('#bub').click());
    for(let i=0;i<40;i++){ if(await p.evaluate(()=>WP.flow.state())==='play') break; await p.waitForTimeout(250); }
    for(let n=0;n<80;n++){ const st=await p.evaluate(()=>WP.flow.state()); if(st==='result') break; const s=await state(p).catch(()=>null); if(s&&s.slots&&!s.slots.every(x=>x.filled)) await fitOne(p); else await p.waitForTimeout(300); }
    ok(await p.evaluate(()=>WP.flow.state())==='result','stage 1 can be played to the end');
    await p.evaluate(()=>{ WP.flow.goBook('title'); }); await p.waitForTimeout(600);
    ok(await p.evaluate(()=>!!document.querySelector('#bookList .bk img')),'the book opens');
    ok(bad.length===0,'no request failed (404 etc.) '+bad.slice(0,3).join(' | '));
    ok(foreign.length===0,'no request left the site '+foreign.slice(0,3).join(' | '));
    ok(errs.filter(e=>!/Failed to load resource/.test(e)).length===0,'no page errors or CSP blocks '+errs.slice(0,3).join(' | '));
  } finally { await b.close(); srv.kill(); fs.rmSync(tmp,{recursive:true,force:true}); }
})();
