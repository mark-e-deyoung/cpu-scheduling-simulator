const { chromium } = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const html = fs.readFileSync('interaction/index.html');
const sha = crypto.createHash('sha256').update(html).digest('hex');
assert.equal(sha, 'b196165e2920701d5b69d500cae79c9767896a22db78370fabb8214a4a0a4b2f');
const report = { sha, profiles: [], failures: [] };
const panels = ['predictPanel','metricsPanel','policyPanel','codePanel','buildPanel','jobControls','switchWrap','agingWrap','preWrap'];
const expected = [[],['predictPanel'],['metricsPanel','policyPanel','jobControls'],['metricsPanel','policyPanel','codePanel','jobControls','switchWrap','agingWrap','preWrap'],['metricsPanel','policyPanel','codePanel','buildPanel','jobControls','switchWrap','agingWrap','preWrap']];
fs.mkdirSync('evidence-disclosure',{recursive:true});
(async() => {
  const server = http.createServer((req,res)=>{if(req.url!=='/'){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch();
  try {
    for(const [name,width,height,touch] of [['desktop',1366,900,false],['portrait',390,844,true]]){
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
      await ctx.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
      const page=await ctx.newPage(); await page.goto(url);
      const profile={name,viewport:{width,height},levels:[]};report.profiles.push(profile);
      for(let n=0;n<5;n++){
        await page.locator('#levels button').nth(n).click();
        const m=await page.evaluate(ids=>{
          const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
          const els=[...document.querySelectorAll('button,input,select,textarea,summary,a')].filter(visible);
          const fold=els.filter(e=>e.getBoundingClientRect().top<innerHeight&&e.getBoundingClientRect().bottom>=0);
          const words=document.body.innerText.trim().split(/\s+/).filter(Boolean).length;
          const visibleText=document.body.innerText.trim();
          return {panels:ids.filter(i=>visible(document.getElementById(i))),words,visibleText,
            interactive:els.length,interactiveExcludingTimeline:els.filter(e=>!e.closest('#timeline')).length,
            aboveFoldControls:fold.length,navButtons:[...document.querySelectorAll('nav button')].filter(visible).length,
            openDetails:[...document.querySelectorAll('details[open]')].filter(visible).length,
            scrollHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight,
            horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2,
            nextAboveFold:document.getElementById('next').getBoundingClientRect().bottom<=innerHeight};
        },panels);
        profile.levels.push({level:n,...m});
        if(JSON.stringify(m.panels)!==JSON.stringify(expected[n]))report.failures.push(name+' L'+n+' panel mismatch '+JSON.stringify(m.panels));
        if(m.openDetails!==0)report.failures.push(name+' L'+n+' details initially open');
        if(m.horizontalOverflow)report.failures.push(name+' L'+n+' horizontal overflow');
        await page.screenshot({path:'evidence-disclosure/'+name+'-L'+n+'.png',fullPage:true,animations:'disabled'});
      }
      await page.locator('#levels button').nth(0).click();
      await page.locator('#next').click();await page.locator('#next').click();
      const before=await page.locator('#clock').innerText();await page.locator('#advance').click();
      const after=await page.locator('#clock').innerText();profile.advanceContinuity={before,after,preserved:before===after};
      profile.predictionBypass={before:await page.locator('#cpu').innerText(),stepEnabled:await page.locator('#next').isEnabled(),playEnabled:await page.locator('#play').isEnabled()};
      await page.locator('#next').click();profile.predictionBypass.afterStep=await page.locator('#clock').innerText();
      await ctx.close();
    }
  } finally {await browser.close();server.close();fs.writeFileSync('evidence-disclosure/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
  assert.deepEqual(report.failures,[]);
})().catch(err=>{console.error(err);process.exit(1)});
