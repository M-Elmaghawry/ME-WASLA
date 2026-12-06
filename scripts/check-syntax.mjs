import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
let count=0;
function check(file){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(result.status!==0){process.stderr.write(result.stderr);process.exit(1);}count++;}
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(/\.(?:js|mjs)$/.test(file))check(file);}}
check(path.join(root,'app.js'));
for(const directory of ['shared','data','ui','config','scripts'])walk(path.join(root,directory));
console.log(`Syntax passed: ${count} JavaScript modules`);
