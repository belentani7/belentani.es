const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const stage='C:/Users/USER/Documents/PROYECTOS/_revision/artist-universe-20261209';
const file=path.join(stage,'index.html');
(async()=>{
 const server=http.createServer((req,res)=>{if(req.url==='/'||req.url==='/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fs.readFileSync(file));}else{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;const report=[];
 try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const scenario of [{name:'desktop',width:1440,height:900},{name:'mobile',width:390,height:844},{name:'fallback',width:390,height:844,fallback:true}]){
 const page=await browser.newPage({viewport:{width:scenario.width,height:scenario.height},deviceScaleFactor:1,isMobile:scenario.width<500,hasTouch:scenario.width<500});
 page.setDefaultTimeout(8000);
 const errors=[],warnings=[],checks=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')warnings.push(m.text());});
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 if(scenario.fallback)await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:original.call(this,t,...a);};});
 try{
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.renderer);
 const state=await page.evaluate(()=>({title:document.title,renderer:document.documentElement.dataset.renderer,scrollWidth:document.documentElement.scrollWidth,width:innerWidth,canvas:[...document.querySelectorAll('canvas')].filter(c=>!!c.getClientRects().length).map(c=>({id:c.id,width:c.width,height:c.height}))}));
 assert.equal(state.scrollWidth,state.width);checks.push('no horizontal overflow');
 assert.equal(state.renderer,scenario.fallback?'canvas2d':'webgl2');checks.push('renderer');
 if(!scenario.fallback){
 assert.equal(await page.locator('#panel').evaluate(e=>e.inert),true);
 await page.locator('#enterBtn').click();assert.equal(await page.locator('#intro').evaluate(e=>e.classList.contains('gone')),true);checks.push('enter');
 await page.locator('#qualSel').selectOption('lite');checks.push('quality change');
 if(scenario.name==='mobile'){
 await page.locator('#menuBtn').click();assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'),'true');
 await page.keyboard.press('Escape');assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'),'false');assert.equal(await page.locator('#linksMobile').evaluate(e=>e.inert),true);checks.push('menu keyboard close');
 await page.locator('#menuBtn').click();await page.locator('#menuBtn').click();assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'),'false');checks.push('menu touch close');
 }
 }else{await page.getByRole('button',{name:'Acercar'}).click();await page.getByRole('button',{name:'Recentrar'}).click();checks.push('fallback zoom and reset');}
 await page.screenshot({path:path.join(stage,'visual-'+scenario.name+'.png'),timeout:15000});
 report.push({scenario,state,checks,errors,warnings,pass:errors.length===0&&warnings.length===0});
 }catch(e){report.push({scenario,checks,errors,warnings,pass:false,failure:e.message});}
 await page.close();
 }
 }finally{if(browser)await browser.close();server.close();}
 fs.writeFileSync(path.join(stage,'VISUAL_TEST.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
 if(report.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});