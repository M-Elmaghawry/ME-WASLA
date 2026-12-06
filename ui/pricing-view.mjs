import { plans } from '../data/plan-catalog.mjs';
import { markets, getMarket } from '../data/market-catalog.mjs';
import { requestCopy } from '../data/manual-request-copy.mjs';
import { escapeHTML as e } from '../shared/html.mjs';
import { contextURL } from '../shared/pricing-state.mjs';
import { priceBooks } from '../data/public-offers.mjs';
import { formatMoney } from '../shared/money.mjs';
export function pricePresentation(lang,state,planId) {
  const t=requestCopy[lang],m=getMarket(state.market),price=priceBooks[m?.id]?.prices[planId];
  const priced=Boolean(price&&price.amountMinor!==null&&price.interval==='month');
  return {priced,label:priced?formatMoney(price.amountMinor,m.currency,lang):t.price,currency:m?.currency||'—',period:priced?t.monthly:''};
}
export function priceNotice(lang,state) {
  return state.market==='EG'?`<p class="notice-banner provisional-price-notice">${e(requestCopy[lang].priceDisclaimer)}</p>`:'';
}
export function marketOptions(lang, selected, empty) {
  return `<option value="">${e(empty)}</option>`+markets.map(m=>`<option value="${m.id}" ${m.id===selected?'selected':''}>${e(m.name[lang])} — ${m.currency}</option>`).join('');
}
export function marketControls(lang,state,remember=false) {
  const t=requestCopy[lang],m=getMarket(state.market);
  return `<div class="regional-controls"><label for="pricing-market">${t.country}<select id="pricing-market">${marketOptions(lang,state.market,t.choose)}</select></label><div class="currency-display">${t.currency}<strong id="selected-currency"><bdi>${m?.currency||'—'}</bdi></strong></div><div class="preference-controls"><label><input type="checkbox" id="remember-market" ${remember?'checked':''}> ${t.remember}</label><button type="button" class="regional-text-button" id="clear-market-preference">${t.clear}</button></div><p>${t.countryHelp}</p><p id="market-status" role="status">${m?.id==='INTL'?t.eligibility:''}</p></div>`;
}
export function planCardsView(lang,state,{enabled=false,compact=false,contactPath=''}={}) {
  const t=requestCopy[lang];
  return plans.map(p=>{
    const price=pricePresentation(lang,state,p.id);
    return `<article class="pricing-card regional-card ${compact?'pricing-compact':''} ${state.planId===p.id?'is-selected':''}" data-plan="${p.id}"><div class="plan-kicker">${t.provisional}</div><h3>${p.name[lang]}</h3><p class="plan-description">${p.description[lang]}</p><p class="regional-price" data-price-state="${price.priced?'provisional':'unknown'}"><bdi>${e(price.label)}</bdi></p><p class="regional-currency">${price.priced?e(price.period):`<bdi>${e(price.currency)}</bdi>`}</p><p class="scope-note">${t.scope}</p>${compact?'':`<ul class="capacity-list">${t.metrics.map(label=>`<li><span>${label}</span><small>${t.unspecified}</small></li>`).join('')}</ul>`}<button type="button" class="regional-select plan-select" data-select-plan="${p.id}" aria-pressed="${state.planId===p.id}">${state.planId===p.id?t.selected:t.select}<span class="sr-only"> — ${p.name[lang]}</span></button>${enabled?`<a class="button regional-primary plan-button" href="${e(contextURL(contactPath,{...state,planId:p.id,requestType:'subscription'}))}">${t.subscription}</a>`:`<button type="button" class="button regional-primary plan-button" disabled aria-describedby="pricing-availability">${t.subscription}</button>`}</article>`;
  }).join('');
}
export function comparisonView(lang,state={}) {
  const t=requestCopy[lang];
  const row=(label,value,className='')=>`<tr class="${className}"><th scope="row">${e(label)}</th>${plans.map(p=>`<td><bdi>${e(typeof value==='function'?value(p):value)}</bdi></td>`).join('')}</tr>`;
  const group=label=>`<tr class="comparison-group"><th colspan="6" scope="colgroup">${e(label)}</th></tr>`;
  return `<section class="regional-comparison" aria-labelledby="comparison-heading"><h2 id="comparison-heading">${t.compare}</h2>${priceNotice(lang,state)}<p id="comparison-hint">${t.tableHint}</p><div class="comparison-scroll" tabindex="0" role="region" aria-labelledby="comparison-heading" aria-describedby="comparison-hint"><table><caption>${t.tableCaption}</caption><thead><tr><th scope="col">${t.compare}</th>${plans.map(p=>`<th scope="col">${p.name[lang]}</th>`).join('')}</tr></thead><tbody>${row(lang==='ar'?'السعر':'Price',p=>{const price=pricePresentation(lang,state,p.id);return price.label+(price.period?' · '+price.period:'');},'comparison-price-row')}${row(t.currency,getMarket(state.market)?.currency||t.choose)}${group(t.groups[0])}${t.metrics.map(label=>row(label,t.scope)).join('')}${group(t.groups[1])}${row(t.functionRow,t.unverified)}${group(t.groups[2])}${row(t.externalRow,t.unspecified)}${group(t.groups[3])}${row(t.serviceRow,t.scope)}</tbody></table></div></section>`;
}
