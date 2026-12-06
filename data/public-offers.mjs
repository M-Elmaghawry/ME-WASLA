import { markets } from './market-catalog.mjs';
import { planIds } from './plan-catalog.mjs';
import { approvedPriceRecords, egyptMonthlyApproval } from './public-price-policy.mjs';
// Only the explicitly approved Egyptian monthly display has amounts. No FX/fallback.
export const priceBooks = Object.freeze(Object.fromEntries(markets.map(m => [m.id, Object.freeze({
  market:m.id, currency:m.currency, exponent:m.exponent, version:m.id==='EG'?egyptMonthlyApproval:'unpriced-v1', approval:m.id==='EG'?'provisional-public':'pending',
  prices:Object.freeze(Object.fromEntries(planIds.map(id => [id,Object.freeze({amountMinor:m.id==='EG'?approvedPriceRecords.find(record=>record.planId===id).amountMinor:null, previewReference:null, interval:m.id==='EG'?'month':null, taxTreatment:null, fees:null})]))),
})])));
