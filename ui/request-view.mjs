import { requestCopy } from '../data/manual-request-copy.mjs';
import { plans } from '../data/plan-catalog.mjs';
import { countryCodes } from '../data/market-catalog.mjs';
import { escapeHTML as e } from '../shared/html.mjs';
import { validateLead } from '../shared/lead-fields.mjs';
import { marketOptions, pricePresentation, priceNotice } from './pricing-view.mjs';

export function requestView(lang,state,context,privacyPath) {
  const t=requestCopy[lang],enabled=context.enabled;
  const price=pricePresentation(lang,state,state.planId);
  const pricePreview=price.priced?`<bdi>${e(price.label)}</bdi> · ${e(price.period)}<bdi id="request-preview-currency" class="sr-only">${e(price.currency)}</bdi>`:`${t.price} · <bdi id="request-preview-currency">${e(price.currency)}</bdi>`;
  const field=(name,label,control,required=false)=>`<div class="request-field"><label for="request-${name}">${label}${required?' <span aria-hidden="true">*</span>':''}</label>${control}<span class="field-error" id="error-${name}"></span></div>`;
  const input=(name,type,attributes='')=>`<input id="request-${name}" name="${name}" type="${type}" aria-describedby="error-${name}" ${attributes}>`;
  const select=(name,options,attributes='')=>`<select id="request-${name}" name="${name}" aria-describedby="error-${name}" ${attributes}>${options}</select>`;
  const options=(items,selected)=>items.map(([value,label])=>`<option value="${value}" ${value===selected?'selected':''}>${e(label)}</option>`).join('');
  const countries=new Intl.DisplayNames([lang],{type:'region'});
  const countryOptions=countryCodes.map(id=>[id,countries.of(id)]).sort((a,b)=>a[1].localeCompare(b[1],lang));
  return `<section class="section regional request-section"><div class="container"><div class="request-overview"><span class="regional-badge">${t.provisional}</span><h2>${state.requestType==='demo'?t.demoTitle:t.subTitle}</h2><p>${state.requestType==='demo'?t.demoHelp:t.subHelp}</p><p>${pricePreview}</p>${priceNotice(lang,state)}<p>${t.scope}</p></div><form id="contact-form" class="contact-form regional-request" novalidate aria-describedby="contact-availability"><p id="contact-availability" class="request-availability">${enabled?t.mock:t.inactive}</p>${enabled?`<button type="button" id="synthetic-example" class="regional-select">${t.fill}</button>`:''}<div id="request-error-summary" class="request-error-summary" role="alert" tabindex="-1" hidden></div><fieldset class="form-grid" ${enabled?'':'disabled'} aria-label="${t.contactTitle}">
    ${field('requestType',t.type,select('requestType',options([['subscription',t.subTitle],['demo',t.demoTitle]],state.requestType)),true)}
    ${field('planId',t.plan,select('planId',options([['',t.noPlan],...plans.map(p=>[p.id,p.name[lang]])],state.planId)),state.requestType==='subscription')}
    ${field('selectedMarket',t.country,select('selectedMarket',marketOptions(lang,state.market,state.requestType==='demo'?t.noMarket:t.choose)),state.requestType==='subscription')}
    ${field('preferredLanguage',t.language,select('preferredLanguage',options([['ar','العربية'],['en','English']],lang)),true)}
    ${field('name',t.name,input('name','text','autocomplete="name" minlength="2" maxlength="100" required'),true)}
    ${field('email',t.email,input('email','email','autocomplete="email" dir="ltr" maxlength="254" required'),true)}
    ${field('country',t.countryField,select('country',options([['',t.choose],...countryOptions],null),'autocomplete="country" required'),true)}
    ${field('business',t.business,input('business','text','autocomplete="organization" maxlength="150"'))}
    ${field('contactPreference',t.channel,select('contactPreference',options([['email',t.emailChannel],...(enabled?[['phone',t.phoneChannel],['whatsapp',t.whatsappChannel]]:[])],'email')),true)}
    ${field('phone',t.phone,input('phone','tel','autocomplete="tel" dir="ltr" maxlength="40"'))}
    <div class="consent-label form-wide"><input type="checkbox" id="contact-consent" name="privacyAcknowledged" required aria-describedby="error-privacyAcknowledged"><label for="contact-consent">${enabled?t.mockAck:t.ack}</label><span class="field-error" id="error-privacyAcknowledged"></span></div>
  </fieldset><div class="consent-label request-policy"><a href="${e(privacyPath)}" class="text-link" ${enabled?'target="_blank" rel="noopener"':''}>${t.privacy}</a><span>${t.policyHelp}</span></div><p id="country-mismatch" role="status"></p><div id="form-status" role="status" aria-live="polite"></div><button type="submit" class="button regional-primary form-submit" ${enabled?'':'disabled'}>${enabled?(state.requestType==='demo'?t.submitDemo:t.submitSub):t.unavailableSubmit}</button></form></div></section>`;
}

export function bindRequestView(lang,{state,context,draft,onContextChange}) {
  const form=document.getElementById('contact-form');
  if(!form) return;
  const t=requestCopy[lang],status=form.querySelector('#form-status');
  for(const [key,value] of Object.entries(draft.fields||{})) {
    const field=form.elements.namedItem(key);
    if(field && !['planId','requestType','selectedMarket'].includes(key)) { if(field.type==='checkbox')field.checked=value===true;else field.value=value??''; }
  }
  if(draft.policyVersion!==context.policyVersion) { form.elements.privacyAcknowledged.checked=false; draft.policyVersion=context.policyVersion; }
  const capture=()=>{
    draft.fields=Object.fromEntries(new FormData(form));
    draft.fields.privacyAcknowledged=form.elements.privacyAcknowledged.checked;
    draft.dirty=Boolean(draft.fields.name||draft.fields.email||draft.fields.phone||draft.fields.business);
    const country=form.elements.country.value,market=form.elements.selectedMarket.value;
    document.getElementById('country-mismatch').textContent=country&&market&&country!==market?t.mismatch:'';
  };
  form.addEventListener('input',capture);
  form.addEventListener('change',event=>{
    capture();
    const key=event.target.name;
    if(['planId','requestType','selectedMarket'].includes(key)) onContextChange({...state,planId:form.elements.planId.value||null,market:form.elements.selectedMarket.value||null,requestType:form.elements.requestType.value},`request-${key}`);
  });
  form.querySelector('#synthetic-example')?.addEventListener('click',()=>{
    for(const [key,value] of Object.entries(context.example||{})) { const field=form.elements.namedItem(key);if(field)field.value=value; }
    capture();
  });
  const showErrors=errors=>{
    form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
    form.querySelectorAll('.field-error').forEach(el=>el.textContent='');
    const summary=form.querySelector('#request-error-summary');
    summary.replaceChildren(); summary.hidden=!Object.keys(errors).length;
    if(summary.hidden)return;
    const heading=document.createElement('p');heading.textContent=t.summary;summary.append(heading);
    for(const key of Object.keys(errors)) {
      const message=t.errors[key]||t.error;
      const field=form.elements.namedItem(key),inline=form.querySelector(`#error-${key}`);
      if(field)field.setAttribute('aria-invalid','true');if(inline)inline.textContent=message;
      const item=document.createElement(field?'a':'p');item.textContent=message;
      if(field){item.href=`#${field.id}`;item.addEventListener('click',event=>{event.preventDefault();field.focus();});}
      summary.append(item);
    }
    summary.focus();
  };
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!context.enabled || typeof context.send!=='function'){status.textContent=t.inactive;return;}
    if(draft.pending)return;
    capture();
    const payload={...draft.fields,planId:form.elements.planId.value||null,selectedMarket:form.elements.selectedMarket.value||null,privacyPolicyVersion:context.policyVersion,pricePreviewReference:null};
    const result=validateLead(payload,{policyVersion:context.policyVersion});showErrors(result.errors);
    if(!result.value)return;
    const serialized=JSON.stringify(result.value);
    if(draft.attemptBody!==serialized){draft.attemptBody=serialized;draft.attemptKey=crypto.randomUUID();}
    draft.pending=true;
    const button=form.querySelector('[type=submit]');button.disabled=true;status.textContent=t.sending;
    try {
      const response=await context.send(result.value,{key:draft.attemptKey});
      if(![200,201].includes(response.status)) {
        if(response.fields)showErrors(response.fields);
        status.textContent=response.status===429?t.rate:response.status===409?t.conflict:t.error;
        if(response.fields?.privacyPolicyVersion){form.elements.privacyAcknowledged.checked=false;draft.fields.privacyAcknowledged=false;}
        return;
      }
      if(response.mock!==true||response.statusText!=='simulated'||!/^DEMO-[A-F0-9-]+$/.test(response.requestReference||''))throw Error('Invalid demonstration receipt');
      status.textContent=`${state.requestType==='demo'?t.receivedDemo:t.receivedSub} ${t.reference}: ${response.requestReference}`;
      draft.dirty=false;
    } catch {status.textContent=t.error;}
    finally{draft.pending=false;if(button.isConnected)button.disabled=false;}
  });
}
