import { markets } from './market-catalog.mjs';
import { planIds } from './plan-catalog.mjs';
// Public-safe empty books only. No private reference input or fallback.
export const priceBooks = Object.freeze(Object.fromEntries(markets.map(m => [m.id, Object.freeze({
  market:m.id, currency:m.currency, exponent:m.exponent, version:'unpriced-v1', approval:'pending',
  prices:Object.freeze(Object.fromEntries(planIds.map(id => [id,Object.freeze({amountMinor:null, previewReference:null, interval:null, taxTreatment:null, fees:null})]))),
})])));
