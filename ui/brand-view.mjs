import {brandAssets} from '../config/brand-assets.mjs';

const escape=value=>String(value).replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));

export function brandLockup({name,href,label=name,inverse=false,base='/',assets=brandAssets}) {
  const asset=inverse?assets.logoDark:assets.logoLight;
  // Full bilingual lockups already contain both names. Missing optional logos
  // fall back to localized text, with no invented replacement artwork.
  const symbol=asset
    ? `<img class="brand-asset" src="${escape(base+asset.src)}" width="${asset.width}" height="${asset.height}" alt="" />`
    : '';
  const wordmark=asset?.fullLockup?'':`<span class="brand-name">${escape(name)}</span>`;
  return `<a class="brand${inverse?' brand-light':''}" href="${escape(href)}" aria-label="${escape(label)}">${symbol}${wordmark}</a>`;
}
