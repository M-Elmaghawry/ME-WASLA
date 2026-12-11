import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {brandAssets} from '../config/brand-assets.mjs';
import {brandLockup} from '../ui/brand-view.mjs';

const option=(key,fallback)=>{const i=process.argv.indexOf('--'+key);return i<0?fallback:process.argv[i+1];};
const base=option('base','/ME-WASLA/'),dist=path.resolve(option('dist','dist'));
const output=path.resolve(option('output','.cache/brand-release/review'));
await fs.mkdir(output,{recursive:true});
const tests=[],captures=[];
const check=(name,pass,evidence={})=>tests.push({name,status:pass?'PASS':'FAIL',...evidence});
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith(base)){res.writeHead(404);res.end();return;}
    let file=path.resolve(dist,url.pathname.slice(base.length));
    if(!file.startsWith(dist+path.sep)&&file!==dist){res.writeHead(403);res.end();return;}
    if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
    res.setHeader('Content-Type',({'.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'})[path.extname(file)]||'application/octet-stream');
    res.end(await fs.readFile(file));
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright-core');
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_BROWSER?{channel:process.env.PLAYWRIGHT_BROWSER}:{})});
  const context=await browser.newContext({reducedMotion:'reduce'});
  const fonts=new Map();
  await context.route('**/*',async route=>{
    const url=route.request().url(),host=new URL(url).origin;
    if(host===origin)return route.continue();
    if(!['https://fonts.googleapis.com','https://fonts.gstatic.com'].includes(host))return route.abort();
    if(!fonts.has(url))fonts.set(url,(async()=>{const r=await route.fetch();const headers=r.headers();delete headers['content-encoding'];delete headers['content-length'];return {status:r.status(),headers,body:await r.body()};})());
    try{await route.fulfill(await fonts.get(url));}catch{fonts.delete(url);await route.abort();}
  });
  const page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  for(const width of [320,375,390,768,800,820,821,850,900,980,981,1024,1440])for(const lang of ['ar','en']){
    await page.setViewportSize({width,height:1000});
    await page.goto(origin+base+lang+'/');await page.locator('main h1').waitFor();await page.evaluate(()=>document.fonts.ready);
    const audit=await page.evaluate(()=>({
      width:document.documentElement.scrollWidth,
      font:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),
      logos:[...document.querySelectorAll('.brand')].map(el=>{const img=el.querySelector('img'),r=img?.getBoundingClientRect();return {label:el.getAttribute('aria-label'),count:el.querySelectorAll('img').length,duplicate:!!el.querySelector('.brand-name'),loaded:img?.complete&&img.naturalWidth>0,alt:img?.getAttribute('alt'),ratio:r?.width/r?.height};}),
      header:[...document.querySelectorAll('.header-inner a,.header-inner button')].filter(el=>el.checkVisibility()).map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right};}),
      favicon:document.querySelector('link[rel="icon"]').getAttribute('href')
    }));
    const name=`${lang}-${width}`;
    check('loaded real font '+name,audit.font.includes(lang==='ar'?'Cairo':'Inter'),{font:audit.font});
    check('header fits '+name,audit.width<=width&&audit.header.every(r=>r.left>=0&&r.right<=width));
    check('undistorted single accessible lockup '+name,audit.logos.length===2&&audit.logos.every(l=>l.loaded&&l.count===1&&!l.duplicate&&l.label&&l.alt===''&&Math.abs(l.ratio-2416/1254)<.01));
    check('base-aware favicon '+name,audit.favicon===base+brandAssets.favicon.src&&(await page.request.get(origin+audit.favicon)).ok());
    for(const [selector,part] of [['.site-header','header'],['.site-footer','footer']]){
      const locator=page.locator(selector);
      if(await locator.count()){
        const filename=`${name}-${part}.png`;await locator.screenshot({path:path.join(output,filename)});captures.push(filename);
      }
    }
    if([821,850].includes(width)){
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.locator('.mobile-menu-toggle').click();
      await page.locator('.primary-nav .nav-cta').waitFor({state:'visible'});
      await page.waitForFunction(()=>getComputedStyle(document.getElementById('primary-nav')).opacity==='1');
      const filename=`${name}-menu.png`;await page.screenshot({path:path.join(output,filename)});captures.push(filename);
      check('open menu stays contained '+name,await page.evaluate(()=>{
        const nav=document.getElementById('primary-nav'),r=nav.getBoundingClientRect();
        return document.documentElement.scrollWidth<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>0&&[...nav.querySelectorAll('a')].every(el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=r.top&&b.bottom<=r.bottom;});
      }));
      await page.keyboard.press('Escape');
    }
  }
  for(const lang of ['ar','en'])for(const route of ['','pricing/','feature-chatbot/']){
    const html=await (await fetch(origin+base+lang+'/'+route)).text();
    check('static favicon '+lang+'/'+route,html.includes(`href="${base}${brandAssets.favicon.src}"`));
    check('missing social exports have no invented metadata '+lang+'/'+route,!/property="og:image"|name="twitter:image"|apple-touch-icon|rel="manifest"/.test(html));
  }
  check('no runtime errors',errors.length===0,{errors});
  check('escape brand labels',brandLockup({name:'Wasla',href:'/?x="<&',label:'"<&'}).includes('aria-label="&quot;&lt;&amp;"'));
  for(const name of ['وصلة','Wasla'])for(const inverse of [false,true]){
    const fallback=brandLockup({name,href:'/',inverse,assets:{}});
    check('missing optional logo has neutral localized fallback '+name+' '+inverse,fallback.includes(`<span class="brand-name">${name}</span>`)&&!fallback.includes('<img')&&!fallback.includes('brand-mark'));
  }
  const svgData=async file=>'data:image/svg+xml;base64,'+(await fs.readFile(path.join(dist,'brand',file))).toString('base64');
  const assets=await Promise.all(['wasla-lockup-ar-light.svg','wasla-lockup-ar-dark.svg','wasla-icon.svg','wasla-favicon.svg'].map(async file=>({file,src:await svgData(file)})));
  const gallery=`<!doctype html><html lang="en"><meta charset="utf-8"><title>Wasla local brand review</title><style>body{margin:32px;font:16px Arial;color:#0B1F66;background:#F3F6FF}section{display:flex;gap:24px;flex-wrap:wrap}figure{margin:0 0 24px;background:white;padding:16px;max-width:100%;box-sizing:border-box}img{max-width:100%;height:auto}figcaption{margin-bottom:12px}a{color:#2563EB}.asset{width:260px}.dark{background:#0B1F66;color:white}.old{display:inline-flex;align-items:center;gap:10px;font-weight:800;font-size:23px}.mark{width:32px;height:32px;display:inline-flex;justify-content:center;align-items:center;gap:3px;border-radius:11px;background:#8B5CF6;transform:rotate(-8deg)}.mark span{width:4px;border-radius:5px;background:white;transform:rotate(8deg)}.mark span:nth-child(1){height:11px}.mark span:nth-child(2){height:19px}.mark span:nth-child(3){height:14px}</style><h1>Wasla — local brand review</h1><p>Real Cairo/Inter fonts. Supplied artwork colors retained with owner approval; only lockup viewBoxes trimmed. No social, raster favicon, Apple or app icon exports supplied.</p><section><figure><figcaption>Previous temporary mark</figcaption><div class="old"><span class="mark"><span></span><span></span><span></span></span>Wasla</div></figure>${assets.map(a=>`<figure class="${a.file.includes('dark')?'dark':''}"><figcaption>${a.file}</figcaption><img class="asset" src="${a.src}" alt="${a.file}"></figure>`).join('')}</section><h2>Headers, footers and responsive menus</h2>${captures.map(file=>`<figure><figcaption><a href="${file}">${file}</a></figcaption><img src="${file}" alt="${file}" loading="lazy"></figure>`).join('')}</html>`;
  await fs.writeFile(path.join(output,'index.html'),gallery);
  await page.setViewportSize({width:1200,height:900});await page.setContent(gallery.split('<h2>')[0]);
  await page.screenshot({path:path.join(output,'contact-sheet.png'),fullPage:true});
}catch(error){check('suite execution',false,{reason:error.stack});}
finally{
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
  const counts={pass:tests.filter(t=>t.status==='PASS').length,fail:tests.filter(t=>t.status==='FAIL').length,skipped:0,blocked:0};
  await fs.writeFile(path.join(output,'results.json'),JSON.stringify({base,counts,tests,captures},null,2));console.log(JSON.stringify({counts,output,failures:tests.filter(t=>t.status==='FAIL')},null,2));
  if(counts.fail)process.exitCode=1;
}
