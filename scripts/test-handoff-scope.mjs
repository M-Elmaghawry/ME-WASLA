import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {brandLockup} from '../ui/brand-view.mjs';
import {brandAssets} from '../config/brand-assets.mjs';
import {plans} from '../data/plan-catalog.mjs';
import {priceBooks} from '../data/public-offers.mjs';
import {assertPublicCatalog} from '../shared/publication.mjs';
import {publicRoutes} from '../shared/route-paths.mjs';
import {requestContext} from '../config/public-request-config.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifestPath='config/approved-source-manifest.json';
const manifest=JSON.parse(await fs.readFile(path.join(root,manifestPath),'utf8'));
const digest=text=>createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
const tests=[],check=(name,pass)=>tests.push({name,status:pass?'PASS':'FAIL'});
const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
const allowed=new Set([...Object.keys(manifest.files),manifestPath]);
check('source inventory is confined to the reviewed manifest',files.every(file=>allowed.has(file)));
check('source manifest has valid paths and SHA-256 entries',Object.entries(manifest.files).every(([file,hash])=>!path.isAbsolute(file)&&!file.split('/').includes('..')&&/^[a-f0-9]{64}$/.test(hash)));
for(const [file,hash] of Object.entries(manifest.files)){
  let bytes;try{bytes=await fs.readFile(path.join(root,file),'utf8');}catch{bytes='';}
  check('approved source preserved '+file,digest(bytes)===hash);
}
check('five plans, unknown capacities, approved Egypt and seven unpriced books',assertPublicCatalog(plans,priceBooks)===true);
for(const base of ['/','/ME-WASLA/'])check('40 localized identities '+base,publicRoutes(base).length===40&&new Set(publicRoutes(base).map(r=>r.pathname)).size===40);
check('ordinary request intake remains disabled',(await requestContext()).enabled===false);
check('approved bilingual light/dark logos and SVG favicon are configured',
  brandAssets.logoLight?.fullLockup===true&&brandAssets.logoDark?.fullLockup===true&&brandAssets.favicon?.type==='image/svg+xml');
check('missing optional exports remain explicit',brandAssets.appIcon===null&&brandAssets.socialArabic===null&&brandAssets.socialEnglish===null);
for(const name of ['وصلة','Wasla']){
  const mark=brandLockup({name,href:'/'});
  check('approved lockup and accessible localized name '+name,mark.includes('wasla-lockup-ar-light.svg')&&mark.includes(`aria-label="${name}"`)&&mark.includes('alt=""')&&!mark.includes('brand-name')&&!mark.includes('brand-mark'));
}
const workflow=await fs.readFile(path.join(root,'.github/workflows/deploy.yml'),'utf8');
check('both Pages jobs remain gated to default branch or explicit dispatch',(workflow.match(/if: github\.event_name == 'workflow_dispatch' \|\| github\.ref_name == github\.event\.repository\.default_branch/g)||[]).length===2);
const counts={pass:tests.filter(t=>t.status==='PASS').length,fail:tests.filter(t=>t.status==='FAIL').length,blocked:0,skipped:0};
const output=path.resolve(root,'.cache/brand-release/handoff-scope.json');
await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify({scope:'Portable preservation of reviewed Phase 1A/1B/2 source; private-history guards remain local evidence',counts,tests},null,2)+'\n');
console.log(JSON.stringify({counts,failures:tests.filter(t=>t.status!=='PASS')},null,2));
if(counts.fail)process.exitCode=1;
