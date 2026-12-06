// Owner-approved PUBLIC display only; no private source document is imported.
export const egyptMonthlyApproval = 'owner-eg-monthly-provisional-2026-12-06';
const amounts = Object.freeze({start:9000,plus:16000,work:29000,business:70000,unlimited:140000});
export const approvedPriceRecords = Object.freeze(Object.entries(amounts).map(([planId,amountMinor])=>Object.freeze({
  market:'EG',planId,currency:'EGP',interval:'month',approval:'provisional-public',approvalId:egyptMonthlyApproval,amountMinor,
})));

export function isApprovedPublicPriceRecord(record) {
  if(!record||typeof record!=='object'||Array.isArray(record))return false;
  const approved=approvedPriceRecords.find(item=>item.planId===record.planId);
  return Boolean(approved)&&Object.keys(record).length===Object.keys(approved).length&&Object.entries(approved).every(([key,value])=>Object.hasOwn(record,key)&&record[key]===value);
}
