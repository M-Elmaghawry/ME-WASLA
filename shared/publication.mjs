import { planIds, metricIds } from '../data/plan-catalog.mjs';
import { markets } from '../data/market-catalog.mjs';
export function assertPublicCatalog(plans, books) {
  if (plans.length !== 5 || plans.some((p,i)=>p.id!==planIds[i])) throw Error('Unexpected plans');
  for (const p of plans) {
    if (p.backendPackageId !== null || p.approval !== 'pending' || p.features.readiness !== 'unverified' || p.features.inclusion !== 'pending') throw Error('Unapproved capability');
    for (const key of metricIds) { const q=p.metrics[key]; if(q.kind!=='unspecified'||q.value!==null||q.enforcementVerified!==false||q.scope!=='subscription'||q.approval!=='pending'||q.definitionVersion!==null) throw Error('Unapproved capacity'); }
  }
  if (Object.keys(books).length!==8) throw Error('Unexpected price books');
  for (const m of markets) {
    const b=books[m.id];
    if(!b || b.currency!==m.currency || b.exponent!==m.exponent || b.approval!=='pending' || Object.keys(b.prices).length!==5) throw Error('Invalid book');
    for(const id of planIds) { const p=b.prices[id]; if(!p || Object.values(p).some(v=>v!==null)) throw Error('Unapproved price metadata'); }
  }
  return true;
}
export function previewChanged(previous, next) {
  return JSON.stringify(previous ?? null) !== JSON.stringify(next ?? null);
}
