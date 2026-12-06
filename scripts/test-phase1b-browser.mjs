import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import http from 'node:http';
import {buildMock} from './fixtures/build-phase1b-mock.mjs';
import {startMockServer} from './fixtures/phase1b-mock-api.mjs';
import {publicRoutes,localizedPath} from '../shared/route-paths.mjs';
import {markets} from '../data/market-catalog.mjs';
import {preferenceKey} from '../shared/pricing-state.mjs';
import {formatMoney} from '../shared/money.mjs';
import {requestCopy} from '../data/manual-request-copy.mjs';

const option=(key,fallback)=>{const i=process.argv.indexOf('--'+key);return i<0?fallback:process.argv[i+1];};
const root=fileURLToPath(new URL('../',import.meta.url)),base=option('base','/ME-WASLA/');
if(option('mode','mock')!=='mock')throw Error('Only explicit synthetic mock testing is supported');
const widths=option('widths','375,390,768,1024,1440').split(',').map(Number);
const output=path.resolve(root,option('output','../audit-output/phase1b-mock-browser-results.json'));
const screenshots=path.resolve(root,option('screenshots','../audit-output/phase1b-mock-screenshots'));
const tests=[],pageErrors=[],externalPosts=[],unexpectedMutations=[];
const check=(name,pass,evidence={})=>tests.push({name,status:pass?'PASS':'FAIL',...evidence});
const payload=()=>({name:'Synthetic Example',email:'wasla@example.invalid',phone:'',country:'EG',business:'Synthetic Example Co',planId:'start',requestType:'subscription',preferredLanguage:'ar',selectedMarket:'EG',contactPreference:'email',pricePreviewReference:null,privacyAcknowledged:true,privacyPolicyVersion:'synthetic-policy-v1'});
let browser,server;
try {
  const dist=await buildMock(base);
  server=await startMockServer({dist,base,testMode:true});
  const endpoint=server.origin+'/__wasla_mock__/requests';
  const post=async(body,key=randomUUID(),origin=server.origin)=>{
    const r=await fetch(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(body)});
    return {status:r.status,body:await r.json()};
  };
  check('server requires explicit test-mode flag',await startMockServer({dist,base}).then(()=>false,()=>true));
  check('cross-origin submission rejected',(await post(payload(),randomUUID(),'https://example.invalid')).status===403);
  const wrongHost=await new Promise((resolve,reject)=>{const request=http.get(server.origin+'/__wasla_mock__/capability',{headers:{Host:'example.invalid'}},response=>{response.resume();resolve(response.statusCode);});request.on('error',reject);});
  check('Host/DNS rebinding rejected',wrongHost===403,{status:wrongHost});
  check('no public lead/admin lookup',(await fetch(server.origin+'/__wasla_mock__/admin/leads')).status===404);
  check('non-synthetic contact rejected',(await post({...payload(),email:'other@example.invalid'})).status===422);
  for(const [name,patch,field] of [['privacy boolean',{privacyAcknowledged:'true'},'privacyAcknowledged'],['stale policy',{privacyPolicyVersion:'old'},'privacyPolicyVersion'],['stale preview',{pricePreviewReference:'unapproved-v2'},'pricePreviewReference'],['invalid country',{country:'INTL'},'country'],['invalid enum',{planId:'checkout'},'planId'],['oversized name',{name:'x'.repeat(101)},'name'],['client amount',{amountMinor:123},'payload']]) {
    const r=await post({...payload(),...patch});check('server validation: '+name,r.status===422&&Boolean(r.body.fields[field]));
  }
  const key=randomUUID(),replies=await Promise.all([post(payload(),key),post(payload(),key)]);
  check('concurrent identical attempts yield one fictional receipt',replies.some(r=>r.status===201)&&replies.some(r=>r.status===200)&&replies[0].body.requestReference===replies[1].body.requestReference);
  check('idempotency key with changed payload conflicts',(await post({...payload(),requestType:'demo'},key)).status===409);
  const lost=await startMockServer({dist,base,testMode:true,scenario:'lost-response'});
  const lostKey=randomUUID();
  const lostSend=()=>fetch(lost.origin+'/__wasla_mock__/requests',{method:'POST',headers:{Origin:lost.origin,'Content-Type':'application/json','Idempotency-Key':lostKey},body:JSON.stringify(payload())});
  await lostSend().catch(()=>{});const recovered=await lostSend();
  check('lost response retry recovers same simulated attempt',recovered.status===200&&lost.metrics.accepted===1&&lost.metrics.replays===1);await lost.close();
  const huge=await fetch(endpoint,{method:'POST',headers:{Origin:server.origin,'Content-Type':'application/json'},body:'x'.repeat(16385)});
  check('bounded request body',huge.status===413);
  const badType=await fetch(endpoint,{method:'POST',headers:{Origin:server.origin,'Content-Type':'text/plain'},body:'{}'});
  check('unsupported content type',badType.status===415);
  let automation;
  try{
    automation=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href:'playwright-core');
    browser=await automation.chromium.launch({headless:true,...(process.env.PLAYWRIGHT_BROWSER?{channel:process.env.PLAYWRIGHT_BROWSER}:{})});
  }catch(error){tests.push({name:'browser environment',status:'BLOCKED',reason:error.message});}
  if(browser){
    const context=await browser.newContext();
    await context.route('**/*',route=>{
      const r=route.request(),url=new URL(r.url());
      if(!['GET','HEAD'].includes(r.method()) && (url.origin!==server.origin || url.pathname!=='/__wasla_mock__/requests')) unexpectedMutations.push({origin:url.origin,path:url.pathname,method:r.method()});
      if(url.origin===server.origin)return route.continue();
      if(r.method()==='POST')externalPosts.push(url.origin);return route.abort();
    });
    const page=await context.newPage();page.setDefaultTimeout(6000);
    page.on('pageerror',error=>pageErrors.push(error.message));
    const visit=async(pathname)=>{await page.goto(server.origin+pathname,{waitUntil:'load'});await page.locator('main h1').waitFor();};
    const switchLanguage=async()=>{if(await page.locator('.mobile-menu-toggle').isVisible())await page.locator('.mobile-menu-toggle').click();await page.locator('.language-switch').click();};
    await fs.mkdir(screenshots,{recursive:true});
    const capture=async filename=>{
      // Reset history-restored sticky-header geometry for a full-page pricing capture.
      // The selection is already in its URL; functional keyboard tests ran above.
      if(filename.includes('-pricing-')) { await page.reload({waitUntil:'load'});await page.locator('main h1').waitFor(); }
      await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'});});
      await page.waitForTimeout(350);
      await page.screenshot({path:path.join(screenshots,filename),fullPage:true});
    };
    for(const width of widths){
      await page.setViewportSize({width,height:1000});
      for(const route of publicRoutes(base)){
        await visit(route.pathname);
        const data=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang,dir:document.documentElement.dir,width:document.documentElement.scrollWidth,canonical:new URL(document.querySelector('link[rel=canonical]').href).pathname}));
        check(`mock route/locale/reflow ${width} ${route.pathname}`,data.h1===1&&data.lang===route.lang&&data.dir===(route.lang==='ar'?'rtl':'ltr')&&data.width<=width+1&&data.canonical===route.pathname,data);
      }
      for(const lang of ['ar','en']){
        const href=page=>localizedPath(base,lang,page);
        await visit(href('pricing'));
        check(`five provisional cards and semantic comparison ${lang} ${width}`,await page.locator('.regional-card').count()===5&&await page.locator('table caption').count()===1&&await page.locator('th[scope=row]').count()>=4);
        for(const market of markets){
          await page.locator('#pricing-market').selectOption(market.id);
          const expected=market.id==='EG'?[9000,16000,29000,70000,140000].map(amount=>formatMoney(amount,'EGP',lang)):Array(5).fill(requestCopy[lang].price);
          check(`market/currency ${lang} ${width} ${market.id}`,(await page.locator('#selected-currency').innerText())===market.currency&&JSON.stringify(await page.locator('.regional-price').allTextContents())===JSON.stringify(expected));
        }
        await page.locator('#pricing-market').selectOption('KW');
        await page.locator('[data-select-plan=work]').click();
        await switchLanguage();
        check(`language retains plan/market ${lang} ${width}`,await page.locator('#pricing-market').inputValue()==='KW'&&await page.locator('[data-select-plan=work]').getAttribute('aria-pressed')==='true');
        await page.goBack();
        check(`history restores plan and market ${lang} ${width}`,await page.locator('#pricing-market').inputValue()==='KW'&&new URL(page.url()).searchParams.get('plan')==='work');
        const scroll=page.locator('.comparison-scroll');await scroll.focus();
        const hasOverflow=await scroll.evaluate(el=>el.scrollWidth>el.clientWidth+1);
        const before=await scroll.evaluate(el=>el.scrollLeft);
        await page.keyboard.press('ArrowLeft');await page.waitForTimeout(150);
        const middle=await scroll.evaluate(el=>el.scrollLeft);
        await page.keyboard.press('ArrowRight');await page.waitForTimeout(150);
        const after=await scroll.evaluate(el=>el.scrollLeft);
        check(`comparison keyboard focus and contained scroll ${lang} ${width}`,await scroll.evaluate(el=>el===document.activeElement)&&(!hasOverflow||before!==middle||middle!==after)&&await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await capture(`${lang}-pricing-${width}.png`);
        await visit(href('contact')+'?request=subscription&plan=start&market=EG');
        await page.locator('[type=submit]').click();
        check(`localized errors focused and associated ${lang} ${width}`,await page.locator('#request-error-summary').isVisible()&&await page.locator('#request-name').getAttribute('aria-invalid')==='true'&&await page.locator('#request-error-summary').evaluate(el=>el===document.activeElement));
        await page.locator('#synthetic-example').click();
        await page.locator('[type=submit]').click();
        check(`privacy not preselected ${lang} ${width}`,await page.locator('#contact-consent').getAttribute('aria-invalid')==='true');
        await page.locator('#contact-consent').check();
        await page.locator('[type=submit]').click();await page.waitForFunction(()=>document.getElementById('form-status').textContent.includes('DEMO-'));
        check(`subscription simulated receipt ${lang} ${width}`,(await page.locator('#form-status').innerText()).includes(lang==='ar'?'عرض محلي':'Local demonstration'));
        await capture(`${lang}-contact-subscription-${width}.png`);
        await page.locator('#request-requestType').selectOption('demo');
        await page.locator('#request-planId').selectOption('');
        await page.locator('#request-selectedMarket').selectOption('');
        await page.locator('#contact-consent').check();
        await page.locator('[type=submit]').click();await page.waitForFunction(()=>document.getElementById('form-status').textContent.includes('DEMO-'));
        const receipt=await page.locator('#form-status').innerText();
        check(`demo receipt is not an appointment ${lang} ${width}`,receipt.includes(lang==='ar'?'لم يُؤكَّد موعد':'no appointment is confirmed'));
        await capture(`${lang}-contact-demo-${width}.png`);
        await switchLanguage();
        check(`draft preserved only in memory on language switch ${lang} ${width}`,await page.locator('#request-name').inputValue()==='Synthetic Example'&&await page.locator('#request-email').inputValue()==='wasla@example.invalid');
      }
      console.log(`Mock 40 routes and both journeys verified at ${width}px`);
    }
    await page.setViewportSize({width:1440,height:1000});
    for(const lang of ['ar','en'])for(const plan of ['start','plus','work','business','unlimited']){
      await visit(localizedPath(base,lang,'pricing')+'?market=OM&plan='+plan);
      await switchLanguage();
      check(`all-plan language identity ${lang} ${plan}`,await page.locator(`[data-select-plan=${plan}]`).getAttribute('aria-pressed')==='true'&&await page.locator('#pricing-market').inputValue()==='OM');
    }
    for(const lang of ['ar','en'])for(const identity of ['pricing','contact']){
      await page.setViewportSize({width:320,height:1000});await visit(localizedPath(base,lang,identity));
      check(`supplemental narrow reflow ${lang} ${identity}`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await page.setViewportSize({width:1440,height:1000});
    await visit(localizedPath(base,'en','pricing'));
    await page.evaluate(()=>localStorage.removeItem('wasla.market.v1'));
    await page.locator('#pricing-market').selectOption('SA');
    check('selection without opt-in writes no preference',await page.evaluate(key=>localStorage.getItem(key),preferenceKey)===null);
    await page.locator('#remember-market').check();
    const pref=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),preferenceKey);
    check('opt-in stores only market/schema/expiry',Object.keys(pref).sort().join(',')==='expiresAt,market,schemaVersion'&&pref.market==='SA');
    await visit(localizedPath(base,'en','pricing'));check('remembered choice restored on refresh',await page.locator('#pricing-market').inputValue()==='SA');
    await visit(localizedPath(base,'en','pricing')+'?market=BH&plan=plus');check('explicit URL overrides preference',await page.locator('#pricing-market').inputValue()==='BH');
    await page.evaluate(()=>localStorage.setItem('wasla.market.v1',JSON.stringify({schemaVersion:1,market:'OM',expiresAt:Date.now()+100000})));
    check('other-tab preference does not replace explicit view',await page.locator('#pricing-market').inputValue()==='BH');
    await page.locator('#clear-market-preference').click();check('clear removes preference but keeps explicit selection',await page.evaluate(key=>localStorage.getItem(key),preferenceKey)===null&&await page.locator('#pricing-market').inputValue()==='BH');
    await page.evaluate(()=>localStorage.setItem('wasla.market.v1','{'));
    await visit(localizedPath(base,'en','pricing'));check('corrupt preference ignored',await page.locator('#pricing-market').inputValue()==='');
    await page.evaluate(()=>localStorage.setItem('wasla.market.v1',JSON.stringify({schemaVersion:1,market:'SA',expiresAt:1})));
    await visit(localizedPath(base,'en','pricing'));check('expired preference ignored',await page.locator('#pricing-market').inputValue()==='');
    const blocked=await browser.newContext();await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('denied');}}));
    await blocked.route('**/*',r=>new URL(r.request().url()).origin===server.origin?r.continue():r.abort());
    const denied=await blocked.newPage();await denied.goto(server.origin+localizedPath(base,'en','pricing'));await denied.locator('#pricing-market').selectOption('AE');await denied.locator('#remember-market').check();
    check('blocked preference storage does not block choice',await denied.locator('#pricing-market').inputValue()==='AE'&&(await denied.locator('#market-status').innerText()).includes('could not remember'));await blocked.close();
    await visit(localizedPath(base,'en','contact')+'?plan=start&market=EG');
    await page.locator('#synthetic-example').click();await page.locator('#contact-consent').check();
    await page.route('**/__wasla_mock__/requests',r=>r.fulfill({status:503,contentType:'application/json',body:'{"code":"UNAVAILABLE"}'}));
    await page.locator('[type=submit]').click();await page.waitForFunction(()=>document.getElementById('form-status').textContent.includes('could not'));
    check('HTTP failure never displays receipt',!(await page.locator('#form-status').innerText()).includes('DEMO-')&&await page.locator('[type=submit]').isEnabled());
    await page.unroute('**/__wasla_mock__/requests');
    await page.route('**/__wasla_mock__/requests',r=>r.fulfill({status:201,contentType:'application/json',body:'{"mock":false,"requestReference":"LIVE-INVALID"}'}));
    await page.locator('[type=submit]').click();await page.waitForFunction(()=>document.getElementById('form-status').textContent.includes('could not'));
    check('invalid/nonmock receipt rejected',!(await page.locator('#form-status').innerText()).includes('LIVE-INVALID'));
    await page.unroute('**/__wasla_mock__/requests');
    await page.route('**/__wasla_mock__/requests',r=>r.fulfill({status:422,contentType:'application/json',body:'{"fields":{"privacyPolicyVersion":"privacyPolicyVersion"}}'}));
    await page.locator('[type=submit]').click();await page.waitForFunction(()=>!document.getElementById('contact-consent').checked);
    check('server policy change clears acknowledgement',await page.locator('#contact-consent').isChecked()===false);await page.unroute('**/__wasla_mock__/requests');
    check('lead values absent from all persistent browser storage',await page.evaluate(()=>!JSON.stringify({...localStorage,...sessionStorage}).includes('example.invalid')));
    check('no external POST or unexpected payment/provisioning mutations',externalPosts.length===0&&unexpectedMutations.length===0);
    check('no browser runtime errors',pageErrors.length===0,{pageErrors});
  }
}catch(error){tests.push({name:'suite execution',status:'FAIL',reason:error.stack});}
finally{
  if(browser)await browser.close();if(server)await server.close();
  const counts=Object.fromEntries(['PASS','FAIL','SKIPPED','BLOCKED'].map(s=>[s.toLowerCase(),tests.filter(t=>t.status===s).length]));
  await fs.writeFile(output,JSON.stringify({scope:'Loopback synthetic demonstration only; no real intake/storage/email/calendar/billing',base,widths,counts,tests,metrics:server?.metrics,externalPosts,unexpectedMutations},null,2));
  console.log(JSON.stringify({counts,output,failures:tests.filter(t=>['FAIL','BLOCKED'].includes(t.status))},null,2));if(counts.fail||counts.blocked)process.exitCode=1;
}
