import { markets } from '../data/market-catalog.mjs';
export function currencyExponent(currency) {
  const market = markets.find(m => m.currency === currency);
  if (!market) throw new RangeError('Unsupported currency');
  return market.exponent;
}
export function parseMinor(decimal, currency) {
  const exponent = currencyExponent(currency);
  if (typeof decimal !== 'string' || !/^\d+(?:\.\d+)?$/.test(decimal)) throw new TypeError('Decimal string required');
  const [whole, fraction=''] = decimal.split('.');
  if (fraction.length > exponent) throw new RangeError('Fractional minor units');
  const value = BigInt(whole) * 10n ** BigInt(exponent) + BigInt(fraction.padEnd(exponent,'0'));
  if (value <= 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Positive safe integer required');
  return Number(value);
}
export function formatMoney(amountMinor, currency, language='ar') {
  const exponent = currencyExponent(currency);
  if (amountMinor === null) return null;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new RangeError('Positive safe integer required');
  if (!['ar','en'].includes(language)) throw new RangeError('Unsupported language');
  const value = BigInt(amountMinor), scale = 10n ** BigInt(exponent);
  const parts = new Intl.NumberFormat(language,{minimumFractionDigits:exponent,maximumFractionDigits:exponent}).formatToParts(0);
  const digit = n => new Intl.NumberFormat(language,{useGrouping:false}).format(n);
  const whole = new Intl.NumberFormat(language).format(value / scale);
  const fraction = String(value % scale).padStart(exponent,'0').replace(/\d/g, x => digit(Number(x)));
  return `${whole}${parts.find(p=>p.type==='decimal').value}${fraction} ${currency}`;
}
