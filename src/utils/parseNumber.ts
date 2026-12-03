import type { MetricValue } from '../types/reel';

const multipliers: Record<string, number> = {
  k: 1_000, mil: 1_000, m: 1_000_000, 'millón': 1_000_000, millones: 1_000_000,
  b: 1_000_000_000,
};

type Separators = { group?: string; decimal?: string };
const localeSeparators = new Map<string, Separators | null>();

function getSeparators(locale?: string) {
  if (!locale) return null;
  const cached = localeSeparators.get(locale);
  if (cached !== undefined) return cached;
  let separators: Separators | null = null;
  try {
    if (Intl.NumberFormat.supportedLocalesOf(locale).length > 0) {
      const parts = new Intl.NumberFormat(locale).formatToParts(1_234_567.8);
      separators = {
        group: parts.find((part) => part.type === 'group')?.value.replace(/\s/u, ' '),
        decimal: parts.find((part) => part.type === 'decimal')?.value,
      };
    }
  } catch {
    // Invalid document language. Only unambiguous formats can be used.
  }
  localeSeparators.set(locale, separators);
  return separators;
}

function integerDigits(value: string, separator?: string): string | null {
  if (/^\d+$/.test(value)) return value;
  if (!separator) return null;
  const [first, ...rest] = value.split(separator);
  if (/^\d{1,3}$/.test(first) && rest.length && rest.every((part) => /^\d{3}$/.test(part))) {
    return first + rest.join('');
  }
  return null;
}

export function parseNumber(raw: string, locale?: string): MetricValue | null {
  const match = raw.trim().toLowerCase().replace(/[\u00a0\u202f]/g, ' ')
    .match(/^([\d., ]+?)\s*(k|mil|m|millón|millones|b)?$/u);
  if (!match) return null;
  const [, numeral, suffix] = match;
  const separators = getSeparators(locale);
  const group = numeral.includes(' ') ? ' ' : separators?.group;
  if (!suffix) {
    const digits = integerDigits(numeral, group);
    if (digits === null || !Number.isSafeInteger(Number(digits))) return null;
    return { value: Number(digits), approximate: false };
  }

  // Without a locale, a single separator followed by three digits is ambiguous.
  const inferredDecimal = /^\d+[.,]\d{1,2}$/.test(numeral) ? numeral.match(/[.,]/)?.[0] : undefined;
  const decimal = separators?.decimal ?? inferredDecimal;
  const [whole, fraction, extra] = decimal ? numeral.split(decimal) : [numeral];
  if (extra !== undefined || (fraction !== undefined && !/^\d+$/.test(fraction))) return null;
  const digits = integerDigits(whole, group);
  if (digits === null) return null;
  const value = Math.round(Number(fraction === undefined ? digits : digits + '.' + fraction) * multipliers[suffix]);
  return Number.isSafeInteger(value) ? { value, approximate: true } : null;
}
