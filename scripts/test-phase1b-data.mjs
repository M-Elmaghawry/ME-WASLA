import test from 'node:test';
import assert from 'node:assert/strict';
import {plans,planIds} from '../data/plan-catalog.mjs';
import {markets,countryCodes} from '../data/market-catalog.mjs';
import {priceBooks} from '../data/public-offers.mjs';
import {assertPublicCatalog,previewChanged} from '../shared/publication.mjs';
import {parseMinor,formatMoney,currencyExponent} from '../shared/money.mjs';
import {preferenceKey,preferenceLifetime,readPreference,savePreference,resolvePricingState,contextURL} from '../shared/pricing-state.mjs';
import {validateLead,normalizePhone} from '../shared/lead-fields.mjs';
import {requestCopy} from '../data/manual-request-copy.mjs';
import {escapeHTML} from '../shared/html.mjs';
import {approvedPriceRecords,isApprovedPublicPriceRecord} from '../data/public-price-policy.mjs';
import {pricePresentation,priceNotice,comparisonView,planCardsView} from '../ui/pricing-view.mjs';
const valid=()=>({name:'Synthetic Example',email:'wasla@example.invalid',phone:'',country:'EG',business:'',planId:'start',requestType:'subscription',preferredLanguage:'ar',selectedMarket:'EG',contactPreference:'email',pricePreviewReference:null,privacyAcknowledged:true,privacyPolicyVersion:'synthetic-policy-v1'});
const check=input=>validateLead(input,{policyVersion:'synthetic-policy-v1'});
test('exact five plans, five approved Egyptian amounts and 35 unknown public prices',()=>{
  assert.equal(assertPublicCatalog(plans,priceBooks),true);
  assert.deepEqual(planIds,['start','plus','work','business','unlimited']);
  assert.equal(Object.values(priceBooks).flatMap(b=>Object.values(b.prices)).filter(p=>p.amountMinor===null).length,35);
  assert.deepEqual(Object.values(priceBooks.EG.prices).map(p=>p.amountMinor),[9000,16000,29000,70000,140000]);
  assert.equal(plans.at(-1).name.en,'Expanded');assert.equal(plans.at(-1).metrics.botSubscribers.value,null);
});
test('Egypt monthly display approval never approves fees, quotas or final quotations',()=>{
  assert.equal(approvedPriceRecords.length,5);
  for(const p of Object.values(priceBooks.EG.prices))assert.deepEqual({interval:p.interval,previewReference:p.previewReference,taxTreatment:p.taxTreatment,fees:p.fees},{interval:'month',previewReference:null,taxTreatment:null,fees:null});
  for(const patch of [{amountMinor:13742},{interval:'year'},{previewReference:'binding-quote'},{fees:0},{taxTreatment:'included'},{guaranteed:true}]){
    const b=structuredClone(priceBooks);Object.assign(b.EG.prices.start,patch);assert.throws(()=>assertPublicCatalog(plans,b));
  }
  for(const patch of [{currency:'USD'},{approval:'final'},{version:'other'},{market:'SA'},{exponent:3},{guaranteed:true}]){
    const b=structuredClone(priceBooks);Object.assign(b.EG,patch);assert.throws(()=>assertPublicCatalog(plans,b));
  }
});
test('every other country stays independently unpriced, including the approved Egyptian numbers',()=>{
  for(const market of markets.filter(m=>m.id!=='EG'))for(const id of planIds){
    assert(Object.values(priceBooks[market.id].prices[id]).every(value=>value===null));
    const b=structuredClone(priceBooks);Object.assign(b[market.id].prices[id],{amountMinor:9000,interval:'month'});assert.throws(()=>assertPublicCatalog(plans,b));
  }
});
test('approved public records require exact context and no additional claims',()=>{
  for(const record of approvedPriceRecords){
    assert(isApprovedPublicPriceRecord(record));assert(Object.isFrozen(record));
    const inherited=Object.assign(Object.create({market:record.market}),record);delete inherited.market;inherited.quota=13742;assert(!isApprovedPublicPriceRecord(inherited));
    for(const patch of [{market:'SA'},{planId:'other'},{currency:'SAR'},{interval:'year'},{approval:'final'},{approvalId:'unknown'},{amountMinor:13742},{seats:0}])assert(!isApprovedPublicPriceRecord({...record,...patch}));
  }
});
test('bilingual Egyptian cards and comparison share monthly prices and the exact owner disclaimer',()=>{
  assert.equal(requestCopy.ar.priceDisclaimer,'الأسعار المعروضة مبدئية وقابلة للتعديل قبل الإطلاق الرسمي. يتم تأكيد السعر النهائي والخدمات المشمولة عند تقديم عرض الاشتراك.');
  assert.equal(requestCopy.en.priceDisclaimer,'Displayed prices are provisional and may change before the official launch. Final pricing and included services will be confirmed in the subscription quotation.');
  for(const lang of ['ar','en']){
    const cards=planCardsView(lang,{market:'EG'}),table=comparisonView(lang,{market:'EG'});
    for(const [i,id]of planIds.entries()){
      const price=pricePresentation(lang,{market:'EG'},id);
      assert.equal(price.label,formatMoney([9000,16000,29000,70000,140000][i],'EGP',lang));assert.equal(price.period,requestCopy[lang].monthly);
      assert(cards.includes(price.label));assert(table.includes(price.label));
    }
    assert(priceNotice(lang,{market:'EG'}).includes(requestCopy[lang].priceDisclaimer));
    assert(table.includes(requestCopy[lang].priceDisclaimer));
    for(const market of [null,...markets.filter(m=>m.id!=='EG').map(m=>m.id)]){
      assert.equal(priceNotice(lang,{market}),'');
      assert(planIds.every(id=>pricePresentation(lang,{market},id).label===requestCopy[lang].price));
    }
  }
});
test('eight independent immutable market books',()=>{
  assert.equal(markets.length,8);assert.equal(countryCodes.length,249);assert(!countryCodes.includes('INTL'));
  assert.notEqual(priceBooks.SA.prices,priceBooks.AE.prices);
  assert.throws(()=>priceBooks.SA.prices.start.amountMinor=7);
});
test('publication guard rejects any amount, quota or unsupported feature claim',()=>{
  const b=structuredClone(priceBooks);b.SA.prices.start.amountMinor=123;
  assert.throws(()=>assertPublicCatalog(plans,b));
  const p=structuredClone(plans);p[4].metrics.pages.kind='unlimited';assert.throws(()=>assertPublicCatalog(p,priceBooks));
  const q=structuredClone(plans);q[0].features.inclusion='included';assert.throws(()=>assertPublicCatalog(q,priceBooks));
});
for(const m of markets)test(`exact money precision ${m.id}/${m.currency}`,()=>{
  assert.equal(currencyExponent(m.currency),m.exponent);
  assert.equal(new Intl.NumberFormat('en',{style:'currency',currency:m.currency}).resolvedOptions().maximumFractionDigits,m.exponent);
  assert.equal(parseMinor(m.exponent===3?'1.234':'12.34',m.currency),1234);
  assert.equal(formatMoney(1234,m.currency,'en'),`${m.exponent===3?'1.234':'12.34'} ${m.currency}`);
  assert(formatMoney(1,m.currency,'ar').endsWith(m.currency));assert.equal(formatMoney(null,m.currency),null);
});
test('money rejects zero, negatives, nonintegers, unsafe numbers, FX/unsupported currency',()=>{
  for(const value of ['0','-1','1.2345','NaN','Infinity','1e3','9007199254740992',''])assert.throws(()=>parseMinor(value,'EGP'));
  for(const value of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>formatMoney(value,'EGP'));
  assert.throws(()=>parseMinor('1','ZZZ'));
  assert.equal(formatMoney(Number.MAX_SAFE_INTEGER,'KWD','en'),'9,007,199,254,740.991 KWD');
});
test('country and plan independent from locale, URL wins and invalid explicit choice never falls back',()=>{
  assert.deepEqual(resolvePricingState('?market=KW&plan=unlimited&request=demo','SA'),{market:'KW',planId:'unlimited',requestType:'demo'});
  assert.equal(resolvePricingState('?market=bad&plan=START','EG').market,null);
  assert.equal(resolvePricingState('','SA').market,'SA');assert.equal(resolvePricingState('').market,null);
  assert.equal(resolvePricingState('?market=GCC').market,null);
  const href=contextURL('/ar/pricing/?tag=a%26b#section',{market:'OM',planId:'work',requestType:'demo'});
  assert.equal(href,'/ar/pricing/?tag=a%26b&market=OM&plan=work&request=demo#section');
});
test('only opted-in preference fields stored; clear, corrupt, expiry and denial are safe',()=>{
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  savePreference(storage,'SA',false,100);assert.equal(map.size,0);
  savePreference(storage,'SA',true,100);assert.deepEqual(JSON.parse(map.get(preferenceKey)),{schemaVersion:1,market:'SA',expiresAt:100+preferenceLifetime});
  assert.equal(readPreference(storage,101),'SA');assert.equal(readPreference(storage,100+preferenceLifetime),null);
  storage.setItem(preferenceKey,'{');assert.equal(readPreference(storage),null);
  savePreference(storage,'SA',true,100);savePreference(storage,null,false);assert.equal(map.size,0);
  const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');},removeItem(){throw Error('denied');}};
  assert.equal(readPreference(denied),null);assert.equal(savePreference(denied,'SA',true),false);
});
test('pending preview/version changes are detected without mutating an accepted external snapshot',()=>{
  const snapshot=Object.freeze({version:'synthetic-v1',currency:'KWD',amountMinor:1234});
  assert(previewChanged(snapshot,{...snapshot,version:'synthetic-v2'}));assert(!previewChanged(snapshot,{...snapshot}));
  resolvePricingState('?market=SA');assert.equal(snapshot.currency,'KWD');
});
test('synthetic valid subscription, demo optional plan and Unicode names',()=>{
  assert.deepEqual(check(valid()).errors,{});
  const demo={...valid(),requestType:'demo',planId:null,selectedMarket:null,name:'اسم اصطناعي'};
  assert.deepEqual(check(demo).errors,{});assert.equal(check(valid()).value.business,null);
  assert.equal(normalizePhone('+٩٩٩ ٠٠٠٠٠٠٠٠٠'),'+999000000000');
});
test('all required fields and allowlisted values validated independently',()=>{
  for(const key of ['name','email','country','planId','selectedMarket','requestType','preferredLanguage','contactPreference'])assert(check({...valid(),[key]:''}).errors[key],key);
  for(const [key,value] of [['country','INTL'],['planId','bad'],['selectedMarket','GCC'],['preferredLanguage','fr'],['requestType','checkout'],['name',{}]])assert(check({...valid(),[key]:value}).errors[key]);
  assert(check({...valid(),extra:'field'}).errors.payload);
});
test('max lengths, controls, email semantics, phone dependency and unsafe markup rendering',()=>{
  for(const [key,value] of [['name','x'.repeat(101)],['name','a\nb'],['business','x'.repeat(151)],['email','a'.repeat(255)+'@example.invalid'],['email','a\nb@example.invalid'],['phone','+123']])assert(check({...valid(),[key]:value}).errors[key]);
  assert(check({...valid(),contactPreference:'whatsapp',phone:''}).errors.phone);
  const result=check({...valid(),email:'Case@EXAMPLE.INVALID'});assert.equal(result.value.email,'Case@example.invalid');
  assert.equal(escapeHTML('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;');
});
test('privacy boolean/version and client-authoritative prices fail closed',()=>{
  for(const value of [false,'true',null])assert(check({...valid(),privacyAcknowledged:value}).errors.privacyAcknowledged);
  assert(check({...valid(),privacyPolicyVersion:'old'}).errors.privacyPolicyVersion);
  assert(check({...valid(),pricePreviewReference:'unapproved'}).errors.pricePreviewReference);
  assert(check({...valid(),amountMinor:123}).errors.payload);
  assert(check({...valid(),amountMinor:9000}).errors.payload);
});
test('bilingual copy has identical leaf keys',()=>{
  const keys=(v,p='')=>Object.entries(v).flatMap(([k,x])=>x&&typeof x==='object'?keys(x,p+k+'.'):[p+k]);
  assert.deepEqual(keys(requestCopy.ar),keys(requestCopy.en));
});
