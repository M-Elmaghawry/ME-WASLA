import {buildMock} from './fixtures/build-phase1b-mock.mjs';
import {startMockServer} from './fixtures/phase1b-mock-api.mjs';
const i=process.argv.indexOf('--base'),base=i<0?'/ME-WASLA/':process.argv[i+1];
const server=await startMockServer({dist:await buildMock(base),base,testMode:true});
console.log(`SYNTHETIC LOCAL DEMONSTRATION ONLY\n${server.origin}${base}ar/pricing/\n${server.origin}${base}en/contact/?request=demo\nUse the synthetic example button. No real records, emails, appointments or subscriptions. Ctrl+C to stop.`);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await server.close();process.exit(0);});
