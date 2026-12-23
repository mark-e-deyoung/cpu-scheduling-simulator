const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('node:path');
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('file://'+path.resolve('index.html'));await page.locator('[data-level="2"]').click();
 await page.locator('#csCost').fill('2');
 await page.locator('[data-goto-tab="1"]').first().click();
 await page.locator('[data-algo="SRTF"]').click();
 await page.locator('#resetPlayBtn').click();
 for(const lang of ['java','python','pseudocode']){await page.locator('#codeLanguage').selectOption(lang);assert.ok((await page.locator('#pseudoBox').innerText()).includes(lang==='java'?'while (':lang==='python'?'while unfinished':'WHILE'));}
 await page.locator('#stepNext').click();await page.locator('[data-algo="PRIORITY"]').click();
 await page.locator('#prioToggle [data-mode="p"]').click();
 await page.locator('#resetPlayBtn').click();await page.locator('#stepNext').click();
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS Chromium language selection, SRTF and priority with switch overhead');
})().catch(e=>{console.error(e);process.exit(1)});
