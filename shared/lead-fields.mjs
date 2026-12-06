import { countryCodes, getMarket } from '../data/market-catalog.mjs';
import { planIds } from '../data/plan-catalog.mjs';
export const leadKeys = Object.freeze(['name','email','phone','country','business','planId','requestType','preferredLanguage','selectedMarket','contactPreference','pricePreviewReference','privacyAcknowledged','privacyPolicyVersion']);
const codepoints = value => [...value].length;
const controls = /[\u0000-\u001f\u007f-\u009f]/u;
export const normalizePhone = value => String(value ?? '').replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0)-(c>='۰'?'۰'.charCodeAt(0):'٠'.charCodeAt(0)))).replace(/[ ()-]/g,'');
export function validateLead(input, {policyVersion=null}={}) {
  if(!input || Array.isArray(input) || typeof input!=='object') return {errors:{payload:'payload'},value:null};
  const errors={};
  if(Object.keys(input).some(k=>!leadKeys.includes(k))) errors.payload='payload';
  const text = key => typeof input[key]==='string' ? input[key].trim() : '';
  const value={...Object.fromEntries(['name','email','phone','country','business','planId','requestType','preferredLanguage','selectedMarket','contactPreference','privacyPolicyVersion'].map(k=>[k,text(k)])),pricePreviewReference:input.pricePreviewReference,privacyAcknowledged:input.privacyAcknowledged};
  for(const key of ['name','email','phone','country','business','planId','requestType','preferredLanguage','selectedMarket','contactPreference','privacyPolicyVersion']) if(input[key]!=null && typeof input[key]!=='string') errors[key]=key;
  if(codepoints(value.name)<2||codepoints(value.name)>100||controls.test(value.name)) errors.name='name';
  if(value.email.length>254||!/^[-!#$%&'*+\/=?^_`{|}~\w]+(?:\.[-!#$%&'*+\/=?^_`{|}~\w]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i.test(value.email)) errors.email='email';
  if(value.email.includes('@')) { const index=value.email.lastIndexOf('@'); value.email=value.email.slice(0,index+1)+value.email.slice(index+1).toLowerCase(); }
  value.phone=normalizePhone(value.phone);
  if((value.phone && !/^\+[1-9]\d{6,14}$/.test(value.phone)) || (['phone','whatsapp'].includes(value.contactPreference)&&!value.phone)) errors.phone='phone';
  if(!countryCodes.includes(value.country)) errors.country='country';
  if(codepoints(value.business)>150||controls.test(value.business)) errors.business='business';
  if(!['subscription','demo'].includes(value.requestType)) errors.requestType='requestType';
  if((value.planId&&!planIds.includes(value.planId)) || (value.requestType==='subscription'&&!value.planId)) errors.planId='planId';
  if((value.selectedMarket&&!getMarket(value.selectedMarket)) || (value.requestType==='subscription'&&!value.selectedMarket)) errors.selectedMarket='selectedMarket';
  if(!['ar','en'].includes(value.preferredLanguage)) errors.preferredLanguage='preferredLanguage';
  if(!['email','phone','whatsapp'].includes(value.contactPreference)) errors.contactPreference='contactPreference';
  if(value.privacyAcknowledged!==true) errors.privacyAcknowledged='privacyAcknowledged';
  if(!policyVersion || value.privacyPolicyVersion!==policyVersion) errors.privacyPolicyVersion='privacyPolicyVersion';
  if(value.pricePreviewReference!==null) errors.pricePreviewReference='pricePreviewReference';
  return {errors,value:Object.keys(errors).length?null:{...value,business:value.business||null,phone:value.phone||null,planId:value.planId||null,selectedMarket:value.selectedMarket||null}};
}
