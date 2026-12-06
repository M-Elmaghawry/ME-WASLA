import {brandAssets} from '../config/brand-assets.mjs';

const escape=value=>String(value).replace(/[&"<>]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[c]));

export function brandLockup({name,href,label=name,inverse=false,base='/'}) {
  const asset=inverse?brandAssets.logoDark:brandAssets.logoLight;
  // Preserve the existing symbol until the approved robot/W vector is supplied.
  const symbol=asset
    ? `<img class="brand-asset" src="${escape(base+asset.src)}" width="${asset.width}" height="${asset.height}" alt="" />`
    : '<span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>';
  return `<a class="brand${inverse?' brand-light':''}" href="${escape(href)}" aria-label="${escape(label)}">${symbol}<span class="brand-name">${escape(name)}</span></a>`;
}
