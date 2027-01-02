import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize, sep } from 'node:path';
const ROOT = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server = createServer(async (req,res)=>{ try { const u=new URL(req.url,'http://x'); let p=decodeURIComponent(u.pathname); if(p.endsWith('/')) p+='index.html'; let t=normalize(join(ROOT,p)); if(!t.startsWith(normalize(ROOT+sep))){res.writeHead(403).end();return;} let b; try{ b=await readFile(t);}catch{ t=join(t,'index.html'); b=await readFile(t);} res.writeHead(200,{'content-type':TYPES[extname(t)]??'application/octet-stream'}); res.end(b);} catch { res.writeHead(404).end('nf'); } });
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port = server.address().port;
const b = await chromium.launch({ channel:'chrome', args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] });
const shots = [];
for (const [path,name] of [['/','artista'],['/universo/','universo'],['/lab/','lab']]) {
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  await p.goto(`http://127.0.0.1:${port}${path}`, { waitUntil:'networkidle' });
  await p.waitForTimeout(1800);
  const f = `${process.cwd()}\\capturas\\${name}-desktop.png`;
  await p.screenshot({ path:f, fullPage:false });
  shots.push(f);
  await p.close();
}
const m = await b.newPage({ viewport:{width:390,height:844}, deviceScaleFactor:1 });
await m.goto(`http://127.0.0.1:${port}/`, { waitUntil:'networkidle' });
await m.waitForTimeout(600);
await m.screenshot({ path:`${process.cwd()}\\capturas\\artista-mobile.png`, fullPage:false });
shots.push(`${process.cwd()}\\capturas\\artista-mobile.png`);
await m.close();
await b.close(); server.close();
console.log(shots.join('\n'));
