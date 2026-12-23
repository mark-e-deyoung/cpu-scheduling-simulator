const {chromium,firefox,webkit}=require('playwright');
const {AxeBuilder}=require('@axe-core/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=process.env.ENGINE||'chromium',channel=process.env.CHANNEL||'';
const report={engine,channel,platform:process.platform,profiles:[],failures:[]};
fs.mkdirSync('evidence',{recursive:true});
const url=pathToFileURL(path.resolve('index.html')).href;
const profiles=[['desktop',1280,800,false],['portrait',390,844,true],['landscape',844,390,true],['tablet',768,1024,true]];
(async()=>{
 const browser=await ({chromium,firefox,webkit}[engine]).launch({headless:true,...(channel?{channel}:{})});
 report.version=browser.version();
 for(const [name,width,height,touch] of profiles){
  const evidence={name,width,height,touch,checks:[],diagnostics:[],accessibility:[],geometry:[],visual:[],controls:[],random:[]};report.profiles.push(evidence);
  const c=await browser.newContext({viewport:{width,height},hasTouch:touch,...(engine==='firefox'?{}:{isMobile:touch}),reducedMotion:'reduce'});
  await c.tracing.start({screenshots:true,snapshots:true});
  const p=await c.newPage();p.setDefaultTimeout(4000);
  p.on('pageerror',e=>evidence.diagnostics.push('pageerror: '+e.message));
  p.on('console',m=>{if(['warning','error'].includes(m.type()))evidence.diagnostics.push(m.type()+': '+m.text())});
  p.on('requestfailed',r=>evidence.diagnostics.push('requestfailed: '+r.url()+' '+r.failure()?.errorText));
  p.on('dialog',async d=>{evidence.diagnostics.push('dialog: '+d.message());await d.dismiss()});
  const loc=s=>p.locator(s).first(),click=async s=>{await loc(s).click();evidence.controls.push(s)}, fill=async(s,v)=>{await loc(s).fill(String(v));await loc(s).press('Tab');evidence.controls.push(s)}, select=async(s,v)=>{await loc(s).selectOption(v);evidence.controls.push(s)};
  const level=n=>click('[data-level="'+n+'"]'),tab=n=>click('[data-tab="'+n+'"]');
  const step=async(label,fn)=>{try{await fn();evidence.checks.push(label)}catch(e){report.failures.push({profile:name,label,error:String(e.stack||e).slice(0,2400)});await p.screenshot({path:'evidence/'+name+'-failure-'+report.failures.length+'.png'}).catch(()=>{})}};
  const open=async()=>{await p.goto(url);await p.evaluate(()=>document.fonts.ready);};
  const aria=async(n)=>assert.equal(await loc('[data-tab="'+n+'"]').getAttribute('aria-selected'),'true');
  await step('offline startup and embedded imagery',async()=>{if(engine==='webkit'){evidence.offlineMethod='intercept and deny all HTTP(S); WebKit setOffline blocks file URL';await p.route(/^https?:\/\//,r=>r.abort('internetdisconnected'));}else{evidence.offlineMethod='context setOffline(true)';await c.setOffline(true);}await open();assert.equal(await p.title().then(x=>x.length>0),true);assert.ok(await p.evaluate(async()=>{for(const i of document.images)i.loading='eager';await Promise.all([...document.images].map(i=>i.decode()));return [...document.images].every(i=>i.complete&&i.naturalWidth>0)}));if(engine==='webkit')await p.unroute(/^https?:\/\//);else await c.setOffline(false)});
  await c.setOffline(false);
  await step('L0–L4 × four tabs: selection, screenshots, geometry, axe',async()=>{
   await open();
   for(let l=0;l<=4;l++){await level(l);assert.ok(await loc('[data-level="'+l+'"]').evaluate(e=>e.classList.contains('active')));
    for(let t=0;t<4;t++){await tab(t);await aria(t);await p.waitForTimeout(350);if(await loc('#contextDisc').isVisible())await click('[data-disc="contextDisc"]');
     const g=await p.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('button,input,select')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().width>0).map(e=>({label:e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,60),left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})).filter(e=>e.left<-2||e.right>document.documentElement.clientWidth+2)}));
     evidence.geometry.push({l,t,...g});
     const shot='evidence/'+name+'-L'+l+'-tab'+t+'.png';await p.screenshot({path:shot,animations:'disabled'});
     await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(350);const one=await p.screenshot({animations:'disabled'}),two=await p.screenshot({animations:'disabled'});evidence.visual.push({l,t,stable:one.equals(two)});
     if(name==='desktop'||name==='portrait'){const a=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();evidence.accessibility.push({l,t,violations:a.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)}))});}
    }
   }
  });
  await step('L0 workload presets, add/remove, fields, context, navigation and level gates',async()=>{await open();await level(0);await tab(0);await click('[data-disc="contextDisc"]');assert.equal(await loc('[data-disc="contextDisc"]').getAttribute('aria-expanded'),'true');await click('[data-disc="contextDisc"]');
   for(const preset of ['textbook','convoy','same','random'])await click('[data-preset="'+preset+'"]');
   await click('#resetBtn');const n=await p.locator('#procList .proc-row').count();await click('#addBtn');assert.equal(await p.locator('#procList .proc-row').count(),n+1);await click('#procList .del');assert.equal(await p.locator('#procList .proc-row').count(),n);
   for(const f of ['arrival','burst','priority'])await fill('#procList input[aria-label$=" '+f+'"]',f==='arrival'?2:3);
   await click('[data-goto-tab="1"]');await aria(1);assert.equal(await loc('[data-algo="SJF"]').isVisible(),false);await click('#tabPrev');await aria(0);await click('#tabNext');await aria(1);await tab(2);await click('#compareBackBtn');await aria(1);await tab(2);await click('#compareUnlockBtn');await aria(2);await level(4);await tab(2);
  });
  await step('L2 all algorithms, settings, language sync, step rail, scrub, play, copy',async()=>{await open();await level(2);await tab(0);await fill('#quantum',3);await fill('#csCost',2);await click('#agingToggle [data-mode="on"]');await click('#agingToggle [data-mode="off"]');await tab(1);
   for(const algo of ['FCFS','SJF','SRTF','RR','PRIORITY']){await click('[data-algo="'+algo+'"]');assert.equal(await loc('[data-algo="'+algo+'"]').getAttribute('aria-checked'),'true');if(algo==='PRIORITY'){await click('#prioToggle [data-mode="p"]');await click('#prioToggle [data-mode="np"]');}
    await click('#resetPlayBtn');const before=await loc('#stepCount').innerText();for(const lang of ['java','python','pseudocode']){await select('#codeLanguage',lang);assert.equal(await loc('#stepCount').innerText(),before);assert.ok((await loc('#pseudoBox').innerText()).includes(lang==='java'?'while (':lang==='python'?'while unfinished':'WHILE'));}
    await click('#stepNext');await p.waitForTimeout(70);assert.notEqual(await loc('#stepCount').innerText(),before);await click('#stepPrev');await p.waitForTimeout(70);await click('#stepRail [data-step]:last-child');await p.waitForTimeout(70);await fill('#scrub',await loc('#scrub').getAttribute('max'));assert.equal(await loc('#stepNext').isDisabled(),true,'scrub at makespan must select final step');
   }
   await click('#resetPlayBtn');await click('#playBtn');await p.waitForTimeout(200);if((await loc('#playBtn').innerText()).includes('Pause'))await click('#playBtn');
   await click('#resetPlayBtn');await click('#stepAuto');await p.waitForTimeout(250);if((await loc('#stepAuto').innerText()).includes('Auto-stepping'))await click('#stepAuto');
   await fill('#scrub',await loc('#scrub').getAttribute('max'));await click('#copyBtn');await loc('#copyMsg').waitFor({state:'visible'});assert.match(await loc('#copyMsg').innerText(),/Copied|Copy failed/);
  });
  await step('L1 prediction commitment, reveal, invalidation and locked race lanes',async()=>{await open();await level(1);await tab(1);await select('#predFirst','P1');await select('#predLast','P2');await select('#predWinner','FCFS');await click('#lockPredBtn');assert.equal(await loc('#revealBtn').isDisabled(),true);await fill('#scrub',await loc('#scrub').getAttribute('max'));assert.equal(await loc('#revealBtn').isEnabled(),true);await click('#revealBtn');await aria(3);if(await loc('#reflectOpenBtn').isVisible() && (await loc('#reflectOpenBtn').getAttribute('aria-expanded'))==='false')await click('#reflectOpenBtn');
   assert.match(await loc('#reflectBox').innerText(),/Actual finish order/);await tab(0);await fill('#procList input[aria-label$=" burst"]',5);await tab(1);assert.equal(await loc('#revealBtn').isDisabled(),true);await tab(2);assert.match(await loc('.race-lane.locked').getAttribute('aria-label'),/^Locked:/);await click('.race-lane.locked');assert.match(await loc('#raceFeedback').innerText(),/locked/);await click('#raceResetBtn');await click('#racePlayBtn');await p.waitForTimeout(250);if((await loc('#racePlayBtn').innerText()).includes('Pause'))await click('#racePlayBtn');await click('.race-lane:not(.locked)');await aria(1);
  });
  await step('L3–L4 model notes, exact oracle, mismatch and download links',async()=>{await open();await level(3);await tab(3);await click('[data-disc="l3Disc"]');assert.equal(await loc('[data-disc="l3Disc"]').getAttribute('aria-expanded'),'true');await level(4);await tab(3);
   const seq=(await loc('#oracleBox').innerText()).match(/Expected tick sequence: ([^\n]+)/)[1];await fill('#diffInput',seq);await click('#diffBtn');assert.match(await loc('#diffBox').innerText(),/Trace matches/);await fill('#diffInput','WRONG');await click('#diffBtn');assert.match(await loc('#diffBox').innerText(),/First divergence at position 1/);assert.equal(await p.locator('#l4Panel a[download]').count(),2);
  });
  await step('timer interruption and workload limits',async()=>{await open();await level(2);await tab(1);await click('#resetPlayBtn');await click('#stepAuto');await click('#resetPlayBtn');assert.match(await loc('#stepAuto').innerText(),/Auto-step$/);const before=await loc('#stepCount').innerText();await p.waitForTimeout(1000);assert.equal(await loc('#stepCount').innerText(),before);await click('#stepAuto');await fill('#scrub',1);assert.match(await loc('#stepAuto').innerText(),/Auto-step$/);await tab(0);await fill('#procList input[aria-label$=" arrival"]',99);while(await loc('#addBtn').isEnabled())await click('#addBtn');assert.equal(await p.locator('#procList .proc-row').count(),10);assert.ok(await p.locator('#procList input[aria-label$=" arrival"]').evaluateAll(es=>es.every(e=>Number(e.value)<=99)));while(await loc('#procList .del').isEnabled())await click('#procList .del');assert.equal(await p.locator('#procList .proc-row').count(),1);await fill('#csCost',99);assert.equal(await loc('#csCost').inputValue(),'10');});
  await step('keyboard activation and deterministic randomized legal interaction',async()=>{await open();await loc('[data-level="4"]').focus();await p.keyboard.press('Enter');assert.ok(await loc('[data-level="4"]').evaluate(e=>e.classList.contains('active')));let seed=20261223;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed};
    for(let i=0;i<48;i++){const action=rng()%7;evidence.random.push({i,action,seed});if(action===0)await level(rng()%5);else if(action===1)await tab(rng()%4);else if(action===2){await tab(0);await click('[data-preset="'+['textbook','convoy','same'][rng()%3]+'"]')}else if(action===3){await tab(1);const a=p.locator('[data-algo]:visible');await a.nth(rng()%await a.count()).click()}else if(action===4){await tab(1);await select('#codeLanguage',['pseudocode','java','python'][rng()%3])}else if(action===5){await tab(1);await click('#resetPlayBtn');await click('#stepNext')}else{await tab(0);await fill('#procList input[aria-label$=" burst"]',1+rng()%12)}}
  });
  await c.tracing.stop({path:'evidence/'+name+'-trace.zip'});
  await c.close();
  if(evidence.diagnostics.length)report.failures.push({profile:name,label:'diagnostics',error:evidence.diagnostics.join('\n').slice(0,2000)});
  if(evidence.geometry.some(g=>g.scrollWidth>g.width+2||g.clipped.length))report.failures.push({profile:name,label:'geometry',error:'Page horizontal overflow or clipped controls; inspect geometry evidence'});
  if(evidence.accessibility.some(a=>a.violations.length))report.failures.push({profile:name,label:'axe',error:'WCAG A/AA findings; inspect accessibility evidence'});
  if(evidence.visual.some(a=>!a.stable))report.failures.push({profile:name,label:'visual repeatability',error:'Consecutive screenshots differ'});
  console.log(JSON.stringify({profile:name,checks:evidence.checks,failures:report.failures.filter(f=>f.profile===name),accessibility:evidence.accessibility.flatMap(a=>a.violations.map(v=>({id:v.id,targets:v.targets.slice(0,5)}))),geometry:evidence.geometry.filter(g=>g.scrollWidth>g.width+2||g.clipped.length).map(g=>({l:g.l,t:g.t,width:g.width,scrollWidth:g.scrollWidth,clipped:g.clipped.slice(0,4)}))}));
  fs.writeFileSync('evidence/manifest.json',JSON.stringify(report,null,2));
 }
 await browser.close();if(report.failures.length)process.exitCode=1;else console.log('PASS all interface profiles');
})().catch(e=>{report.failures.push({label:'runner',error:String(e)});fs.writeFileSync('evidence/manifest.json',JSON.stringify(report,null,2));console.error(e);process.exit(1)});
