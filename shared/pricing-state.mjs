import { planIds } from '../data/plan-catalog.mjs';
import { getMarket } from '../data/market-catalog.mjs';
export const preferenceKey = 'wasla.market.v1';
export const preferenceLifetime = 90 * 24 * 60 * 60 * 1000;
export function readPreference(storage, now=Date.now()) {
  try {
    const value=JSON.parse(storage?.getItem(preferenceKey) ?? 'null');
    if(value?.schemaVersion===1 && Object.keys(value).sort().join(',')==='expiresAt,market,schemaVersion' && getMarket(value.market) && Number.isSafeInteger(value.expiresAt) && value.expiresAt>now && value.expiresAt<=now+preferenceLifetime) return value.market;
  } catch { /* Preferences must not prevent navigation. */ }
  return null;
}
export function savePreference(storage, market, remember, now=Date.now()) {
  if(!storage) return false;
  try {
    if(remember && getMarket(market)) storage?.setItem(preferenceKey, JSON.stringify({schemaVersion:1,market,expiresAt:now+preferenceLifetime}));
    else storage?.removeItem(preferenceKey);
    return true;
  } catch { return false; }
}
export function resolvePricingState(search, remembered=null) {
  const query = new URLSearchParams(search);
  const market=query.has('market') ? (getMarket(query.get('market'))?.id ?? null) : (getMarket(remembered)?.id ?? null);
  return {market, planId:planIds.includes(query.get('plan'))?query.get('plan'):null, requestType:query.get('request')==='demo'?'demo':'subscription'};
}
export function contextURL(href, state) {
  const url = new URL(href, 'https://context.invalid');
  for (const [key,value] of [['market',state.market],['plan',state.planId]]) { if(value) url.searchParams.set(key,value); else url.searchParams.delete(key); }
  if(state.requestType==='demo') url.searchParams.set('request','demo');
  else if(url.searchParams.has('request')) url.searchParams.set('request','subscription');
  return url.pathname+url.search+url.hash;
}
