import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {artifactViolations,privateCanary} from './test-publication-boundary.mjs';
import {approvedPriceRecords} from '../data/public-price-policy.mjs';

export function sourceViolations(file,text){
  const hits=[];
  if(/(?:^|\/)(?:audit-output|private-recovery|node_modules|dist|\.git|\.cache)(?:\/|$)|(?:^|\/)\.env(?:\.|$)|\.bundle$/i.test(file))hits.push('private/generated path');
  if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bAKIA[A-Z0-9]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bsk_live_[A-Za-z0-9]{20,}\b|\bsk-proj-[A-Za-z0-9_-]{20,}\b/.test(text))hits.push('secret signature');
  if(/\b(?:clientSecret|apiKey|accessToken|password)["']?\s*[:=]\s*["'][A-Za-z0-9_/-]{16,}["']/i.test(text))hits.push('credential assignment');
  if(!file.startsWith('scripts/')&&/"documentType"\s*:\s*"pricing-planning-data"/.test(text))hits.push('internal pricing payload');
  if(/(?:[A-Z]:\\(?:Users|zz-CODING)\\|\/Users\/[^/]+\/)/i.test(text))hits.push('personal machine path');
  const emails=text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)||[];
  if(emails.some(email=>!/@(?:[a-z0-9-]+\.)*(?:invalid|example\.com|example\.org|example\.net)$/i.test(email)))hits.push('non-example email requires review');
  return hits;
}

if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  const root=fileURLToPath(new URL('../',import.meta.url)),tests=[];
  const check=(name,pass,evidence={})=>tests.push({name,status:pass?'PASS':'FAIL',...evidence});
  const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  for(const file of files)check('source safety '+file,sourceViolations(file,await fs.readFile(path.join(root,file),'utf8')).length===0,{hits:sourceViolations(file,await fs.readFile(path.join(root,file),'utf8'))});
  check('private directory positive control',sourceViolations('private-recovery/recovery.bundle','').length>0);
  check('private payload positive control',sourceViolations('data/internal.json',JSON.stringify({documentType:['pricing','planning','data'].join('-')})).length>0);
  check('private key positive control',sourceViolations('data/key.txt',['-----BEGIN','PRIVATE KEY-----'].join(' ')).length>0);
  check('synthetic customer address positive control',sourceViolations('data/customer.json',JSON.stringify({email:['fictional-customer','unapproved-domain.test'].join('@')})).length>0);
  check('synthetic fixture negative control',sourceViolations('scripts/fixture.mjs','wasla@example.invalid').length===0);
  check('safe public unknown amount negative control',artifactViolations('amountMinor:null; Price to be confirmed').length===0);
  check('exact owner-approved public record negative control',artifactViolations(JSON.stringify(approvedPriceRecords[0])).length===0);
  check('approved number in unauthorized regional record positive control',artifactViolations(JSON.stringify({...approvedPriceRecords[0],market:'SA'})).includes('numeric amount'));
  for(const [name,value] of [['plain',privateCanary],['encoded',Buffer.from(privateCanary).toString('base64')],['structured synthetic price',JSON.stringify({amountMinor:13742})],['displayed synthetic price','137.42 EGP'],['Offer schema',JSON.stringify({'@type':'Offer'})]])check('artifact positive control '+name,artifactViolations(value).length>0);
  const counts={pass:tests.filter(t=>t.status==='PASS').length,fail:tests.filter(t=>t.status==='FAIL').length,blocked:0,skipped:0};
  const output=path.resolve(root,'.cache/brand-release/handoff-source-safety.json');
  await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify({counts,files:files.length,tests,limitations:'Known signatures and conservative review rules; protected real-reference checks run separately outside the repository. Synthetic fixtures remain source-only.'},null,2)+'\n');
  console.log(JSON.stringify({counts,files:files.length,failures:tests.filter(t=>t.status==='FAIL')},null,2));
  if(counts.fail)process.exitCode=1;
}
