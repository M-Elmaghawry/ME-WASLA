import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {plans} from '../data/plan-catalog.mjs';
import {priceBooks} from '../data/public-offers.mjs';
import {assertPublicCatalog} from '../shared/publication.mjs';
export const privateCanary='WASLA_PRIVATE_CANARY_D7B831C9';
export function artifactViolations(text) {
  const variants=[privateCanary,encodeURIComponent(privateCanary),Buffer.from(privateCanary).toString('base64')];
  const forbidden=[...variants,'__wasla_mock__','synthetic-policy-v1','wasla@example.invalid','pricing-planning-data','user_transcribed_reference_table','WASLA-PRICING-REFERENCE-DRAFT','phase1b-private/','backendExportAllowed'];
  const hits=forbidden.filter(value=>text.includes(value));
  if(/\b(?:amountMinor|amount_minor)["']?\s*:\s*[1-9]\d*/.test(text))hits.push('numeric amount');
  if(/"@type"\s*:\s*"(?:Offer|AggregateOffer)"/.test(text))hits.push('Offer schema');
  if(/\b\d[\d,.]*\s*(?:EGP|SAR|AED|KWD|QAR|BHD|OMR|USD)\b|(?:جنيه|ريال|درهم|دينار)\s*\d/.test(text))hits.push('unapproved monetary text');
  return hits;
}
export async function scanArtifacts(directory) {
  const files=[];async function walk(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isSymbolicLink())throw Error('Symlink in public artifact');if(entry.isDirectory())await walk(file);else files.push(file);}}
  await walk(directory);
  return {files:files.length,violations:(await Promise.all(files.map(async file=>({file,hits:artifactViolations(await fs.readFile(file,'utf8'))})))).filter(x=>x.hits.length)};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  const option=(key,fallback)=>{const i=process.argv.indexOf('--'+key);return i<0?fallback:process.argv[i+1];};
  const root=fileURLToPath(new URL('../',import.meta.url)),dist=path.resolve(root,option('dist','dist'));
  assertPublicCatalog(plans,priceBooks);
  const tests=[];
  const check=(name,pass,evidence={})=>tests.push({name,status:pass?'PASS':'FAIL',...evidence});
  for(const [name,value] of [['html',`<p>${privateCanary}</p>`],['javascript',`const value='${privateCanary}'`],['json',JSON.stringify({value:privateCanary})],['source map',JSON.stringify({sourcesContent:[privateCanary]})],['encoded',Buffer.from(privateCanary).toString('base64')],['mock endpoint','/__wasla_mock__/requests'],['private reference','{"documentType":"pricing-planning-data"}']])check('positive canary detection: '+name,artifactViolations(value).length>0);
  check('negative safe control',artifactViolations('Price to be confirmed; amountMinor:null').length===0);
  check('synthetic structured amount positive control',artifactViolations('{"amountMinor":13742}').includes('numeric amount'));
  check('synthetic monetary text positive control',artifactViolations('<p>137.42 EGP</p>').includes('unapproved monetary text'));
  const controls=path.resolve(root,'../audit-output/phase1b-isolation-controls');
  const positive=path.join(controls,'positive'),negative=path.join(controls,'negative');
  await fs.mkdir(positive,{recursive:true});await fs.mkdir(negative,{recursive:true});
  for(const extension of ['html','js','json','map'])await fs.writeFile(path.join(positive,'canary.'+extension),privateCanary);
  await fs.writeFile(path.join(negative,'safe.json'),JSON.stringify({amountMinor:null}));
  const positiveResult=await scanArtifacts(positive),negativeResult=await scanArtifacts(negative);
  check('actual recursive positive artifact scan',positiveResult.violations.length===4,{files:positiveResult.files,detected:positiveResult.violations.length});
  check('actual recursive negative artifact scan',negativeResult.violations.length===0,{files:negativeResult.files});
  const result=await scanArtifacts(dist);check('public artifact isolation',result.violations.length===0,result);
  check('immutable ordinary request configuration',(await import('../config/public-request-config.mjs')).requestContext && (await (await import('../config/public-request-config.mjs')).requestContext()).enabled===false);
  const counts={pass:tests.filter(t=>t.status==='PASS').length,fail:tests.filter(t=>t.status==='FAIL').length,skipped:0,blocked:0};
  const output=path.resolve(root,option('output','../audit-output/phase1b-publication-results.json'));
  await fs.writeFile(output,JSON.stringify({scope:'Public output only; synthetic canary positive/negative checks',counts,tests},null,2));
  console.log(JSON.stringify({counts,files:result.files,violations:result.violations,output}));if(counts.fail)process.exitCode=1;
}
