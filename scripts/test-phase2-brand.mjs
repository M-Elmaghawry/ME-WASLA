import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import {publicRoutes} from '../shared/route-paths.mjs';

const option=(key,fallback)=>{const i=process.argv.indexOf('--'+key);return i<0?fallback:process.argv[i+1];};
const root=fileURLToPath(new URL('../',import.meta.url));
const base=option('base','/ME-WASLA/'), dist=path.resolve(root,option('dist','dist'));
const baseline=process.argv.includes('--baseline');
const output=path.resolve(root,option('output','../audit-output/phase2-brand.json'));
const screenshots=path.resolve(root,option('screenshots','../audit-output/phase2-after'));
const tests=[], captures=[], errors=[], requests=[];
const check=(name,pass,evidence={})=>tests.push({name,status:pass?'PASS':'FAIL',...evidence});
const server=http.createServer(async(req,res)=>{
  requests.push(req.method);
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(!pathname.startsWith(base)){res.writeHead(404);res.end();return;}
    let file=path.resolve(dist,pathname.slice(base.length));
    if(file!==dist&&!file.startsWith(dist+path.sep)){res.writeHead(403);res.end();return;}
    let status=200;
    try{if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');await fs.access(file);}
    catch{status=404;file=path.join(dist,'404.html');}
    const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'};
    res.writeHead(status,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
    res.end(req.method==='HEAD'?undefined:await fs.readFile(file));
  }catch{res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
  let automation;
  try{
    automation=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href:'playwright-core');
    browser=await automation.chromium.launch({headless:true,...(process.env.PLAYWRIGHT_BROWSER?{channel:process.env.PLAYWRIGHT_BROWSER}:{})});
  }catch(error){tests.push({name:'installed browser tooling',status:'BLOCKED',reason:error.message});}
  if(browser){
    const context=await browser.newContext({reducedMotion:'reduce'});
    await context.addInitScript(()=>{
      window.brandAuditCLS=0;
      new PerformanceObserver(list=>{for(const entry of list.getEntries())if(!entry.hadRecentInput)window.brandAuditCLS+=entry.value;}).observe({type:'layout-shift',buffered:true});
    });
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const routes=[...publicRoutes(base).filter(r=>r.page!=='feature'||r.feature==='chatbot'),...['ar','en'].map(lang=>({lang,page:'pricing-eg',pathname:`${base}${lang}/pricing/?market=EG`})),...['ar','en'].map(lang=>({lang,page:'404',pathname:`${base}${lang}/brand-audit-missing/`}))];
    await fs.mkdir(screenshots,{recursive:true});
    for(const width of [375,1440]){
      await page.setViewportSize({width,height:1000});
      for(const route of routes){
        const response=await page.goto(origin+route.pathname,{waitUntil:'load'});
        await page.locator('main h1').waitFor();
        const name=`${route.lang}-${route.page}-${width}`;
        const filename=name+'.png';
        await page.screenshot({path:path.join(screenshots,filename),fullPage:true});
        captures.push(filename);
        check('capture '+name,response.status()===(route.page==='404'?404:200));
        if(baseline)continue;
        const audit=await page.evaluate(()=>{
          const css=getComputedStyle(document.documentElement);
          const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
          const over=(a,b)=>{const alpha=a[3]??1;return a.slice(0,3).map((v,i)=>v*alpha+b[i]*(1-alpha));};
          const lum=a=>a.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
          const failures=[], gradients=new Set();
          for(const el of document.querySelectorAll('body *')){
            if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!el.checkVisibility({checkVisibilityCSS:true,checkOpacity:true})||el.closest('[aria-disabled=true],:disabled'))continue;
            const ancestors=[];let node=el;
            while(node){const st=getComputedStyle(node);ancestors.unshift({color:st.backgroundColor,image:st.backgroundImage});if(st.backgroundImage!=='none')gradients.add(node.className);node=node.parentElement;}
            // Conservatively check every gradient stop, including alpha layers.
            // Opaque descendant surfaces mask the ancestors as they do in the browser.
            let backgrounds=[[255,255,255]];
            for(const layer of ancestors){
              backgrounds=backgrounds.map(bg=>over(rgb(layer.color),bg));
              const stops=layer.image.match(/rgba?\([^)]+\)/g)||[];
              if(stops.length)backgrounds=backgrounds.flatMap(bg=>stops.map(stop=>over(rgb(stop),bg)));
              backgrounds=[...new Map(backgrounds.map(bg=>[JSON.stringify(bg),bg])).values()];
            }
            const st=getComputedStyle(el);
            const candidates=backgrounds.map(bg=>{const fg=over(rgb(st.color),bg),a=lum(fg),b=lum(bg);return {bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});
            const {ratio,bg}=candidates.reduce((a,b)=>a.ratio<b.ratio?a:b);
            const large=parseFloat(st.fontSize)>=24||(parseFloat(st.fontSize)>=18.66&&parseFloat(st.fontWeight)>=700);
            if(ratio+.01<(large?3:4.5))failures.push({selector:el.tagName+'.'+el.className,text:el.textContent.trim().slice(0,65),ratio:Math.round(ratio*100)/100,color:st.color,background:bg});
          }
          const targets=[...document.querySelectorAll('button:not(:disabled),.language-switch,.footer-language,.footer-link,.nav-link,.category-pill,.button')].filter(el=>el.checkVisibility({checkVisibilityCSS:true})).filter(el=>{const r=el.getBoundingClientRect();return r.height<43||r.width<43;}).map(el=>({selector:el.className,height:el.getBoundingClientRect().height,width:el.getBoundingClientRect().width}));
          return {tokens:Object.fromEntries(['brand-navy','brand-blue','brand-cyan','brand-purple','brand-ice','brand-white'].map(k=>[k,css.getPropertyValue('--'+k).trim()])),failures,gradientReview:[...gradients],targets,width:document.documentElement.scrollWidth,font:getComputedStyle(document.body).fontFamily,headingSpacing:getComputedStyle(document.querySelector('h1')).letterSpacing,transition:getComputedStyle(document.querySelector('.button')||document.body).transitionDuration,cls:window.brandAuditCLS};
        });
        check('approved palette '+name,JSON.stringify(Object.values(audit.tokens).map(v=>v.toUpperCase()))===JSON.stringify(['#0B1F66','#2563EB','#06D6D0','#8B5CF6','#F3F6FF','#FFFFFF']));
        check('text contrast including gradient stops '+name,audit.failures.length===0,{failures:audit.failures,gradientReview:audit.gradientReview});
        check('control targets '+name,audit.targets.length===0,{failures:audit.targets});
        check('reflow and bilingual typography '+name,audit.width<=width&&audit.font.includes(route.lang==='ar'?'Cairo':'Inter')&&(route.lang!=='ar'||audit.headingSpacing==='normal'||audit.headingSpacing==='0px'),{font:audit.font,width:audit.width});
        check('reduced motion '+name,audit.transition.split(',').every(v=>parseFloat(v)<=.001));
        check('offline initial layout stability '+name,audit.cls<=.1,{cls:audit.cls});
        if(route.page==='home'){
          const separated=await page.evaluate(()=>{
            const a=document.querySelector('.note-bottom').getBoundingClientRect(),b=document.querySelector('.visual-disclaimer').getBoundingClientRect();
            return a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left;
          });
          check('illustration labels do not overlap '+name,separated);
        }
      }
      console.log(`Captured and reviewed ${routes.length} localized pages at ${width}px`);
    }
    check('no runtime errors or submission',!errors.length&&requests.every(method=>['GET','HEAD'].includes(method)),{errors});
    await context.close();
  }
  for(const file of await fs.readdir(path.join(dist,'assets'))){
    if(!/\.(css|js)$/.test(file))continue;
    const bytes=await fs.readFile(path.join(dist,'assets',file));
    const gzip=gzipSync(bytes).length;
    check('compressed asset budget '+path.extname(file),gzip<(file.endsWith('.css')?15000:35000),{bytes:bytes.length,gzip});
  }
}catch(error){tests.push({name:'suite execution',status:'FAIL',reason:error.stack});}
finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
  const counts=Object.fromEntries(['PASS','FAIL','BLOCKED','SKIPPED'].map(s=>[s.toLowerCase(),tests.filter(t=>t.status===s).length]));
  await fs.mkdir(path.dirname(output),{recursive:true});
  await fs.writeFile(output,JSON.stringify({base,baseline,counts,captures,tests,limitations:'Offline installed Edge; computed text colors and conservative gradient stops, supplemented by visual review. Excludes disabled controls and pseudo-elements; no screen-reader, physical-device or WCAG certification. CLS is an offline initial-load observation, not field Core Web Vitals.'},null,2)+'\n');
  console.log(JSON.stringify({counts,captures:captures.length,output,failures:tests.filter(t=>t.status!=='PASS').map(({name,status,reason})=>({name,status,reason}))},null,2));
  if(counts.fail||counts.blocked)process.exitCode=1;
}
