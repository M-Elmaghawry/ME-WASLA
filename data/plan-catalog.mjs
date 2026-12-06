export const planIds = Object.freeze(['start', 'plus', 'work', 'business', 'unlimited']);
export const metricIds = Object.freeze(['facebookAccounts', 'pages', 'stores', 'botSubscribers']);
const names = [['البداية', 'Start'], ['بلس', 'Plus'], ['الأعمال', 'Work'], ['بيزنس', 'Business'], ['الخطة الموسّعة', 'Expanded']];
const descriptions = [
  ['خيار مقترح لبدء تنظيم التواصل مع العملاء.', 'A proposed starting point for organizing customer conversations.'],
  ['خيار مقترح لمراجعة احتياجات نشاطك المتنامي.', 'A proposed option for reviewing your growing business needs.'],
  ['خيار مقترح للعمليات المتنامية، مع مراجعة الاحتياجات والحدود.', 'A proposed option for growing operations, with needs and limits reviewed.'],
  ['خيار مقترح للعمليات الأكبر؛ تُراجع التفاصيل في عرض السعر.', 'A proposed option for larger operations; details are reviewed in the quote.'],
  ['خيار مقترح لاحتياجات أوسع؛ تُحدد الحدود قبل الاعتماد.', 'A proposed option for broader needs; limits require approval.'],
];
export const plans = Object.freeze(planIds.map((id, i) => Object.freeze({
  id, name: Object.freeze({ar: names[i][0], en: names[i][1]}),
  description: Object.freeze({ar: descriptions[i][0], en: descriptions[i][1]}),
  approval: 'pending', backendPackageId: null,
  metrics: Object.freeze(Object.fromEntries(metricIds.map(key => [key, Object.freeze({kind:'unspecified', value:null, scope:'subscription', definitionVersion:null, approval:'pending', enforcementVerified:false})]))),
  features: Object.freeze({readiness:'unverified', inclusion:'pending'}),
})));
