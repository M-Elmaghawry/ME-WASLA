import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
export async function buildMock(base) {
  if(!['/','/ME-WASLA/'].includes(base))throw Error('Unsupported test base');
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const dist=path.resolve(root,'../audit-output',base==='/'?'phase1b-mock-root-dist':'phase1b-mock-project-dist');
  const fixture=fileURLToPath(new URL('./phase1b-mock-config.mjs',import.meta.url));
  await build({root,configFile:false,base,logLevel:'warn',plugins:[{name:'synthetic-request-config',enforce:'pre',resolveId(source){if(source==='./config/public-request-config.mjs')return fixture;}}],build:{outDir:dist,emptyOutDir:false}});
  return dist;
}
