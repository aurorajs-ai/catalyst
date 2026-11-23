import {
  toolsSherpaApocopateOne,
  toolsSherpaSpellInteger,
} from './tools-sherpa-spell-integer.function.js';

const CLOCK_TIME = /\b(\d{1,2}):(\d{2})\b/g;
// A thousands-grouped integer ("4.300", optionally with decimals) before a plain number: "3.5" is a decimal.
const NUMBER = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?/g;
const GROUPED_INTEGER = /^\d{1,3}(?:\.\d{3})+$/;
// An amount directly followed by `€`: the noun "euro(s)" needs the apocope ("un euro", "veintiún euros").
const AMOUNT_IN_EUROS = new RegExp(`(${NUMBER.source})\\s*€`, 'g');

function spellDecimalPart(fraction: string): string {
  const zeros = fraction.match(/^0*/)?.[0].length ?? 0;
  const leadingZeros = Array<string>(zeros).fill('cero');
  const rest = fraction.slice(zeros);
  return [...leadingZeros, ...(rest === '' ? [] : [toolsSherpaSpellInteger(rest)])].join(' ');
}

function spellNumber(text: string): string {
  if (GROUPED_INTEGER.test(text)) {
    return toolsSherpaSpellInteger(text.replaceAll('.', ''));
  }
  // A comma is always the decimal separator, so the dots before it are thousands separators.
  const comma = text.indexOf(',');
  const separator = comma === -1 ? text.search(/\./) : comma;
  if (separator === -1) {
    return toolsSherpaSpellInteger(text);
  }
  const integer = text.slice(0, separator).replaceAll('.', '');
  return `${toolsSherpaSpellInteger(integer)} coma ${spellDecimalPart(text.slice(separator + 1))}`;
}

function spellAmountInEuros(amount: string): string {
  if (/^\d+$/.test(amount)) {
    return amount.replace(/^0+(?=\d)/, '') === '1'
      ? 'un euro'
      : `${toolsSherpaApocopateOne(spellNumber(amount))} euros`;
  }
  if (GROUPED_INTEGER.test(amount)) {
    return `${toolsSherpaApocopateOne(spellNumber(amount))} euros`;
  }
  return `${spellNumber(amount)} euros`;
}

function spellClockTime(hours: string, minutes: string): string {
  // The hour feminine ("la una", "las veintiuna") applies to every hour ending in one.
  const hour = toolsSherpaSpellInteger(hours).replace(/uno$/, 'una');
  if (minutes === '00') return `${hour} en punto`;
  const padded = minutes.startsWith('0')
    ? `cero ${toolsSherpaSpellInteger(minutes)}`
    : toolsSherpaSpellInteger(minutes);
  return `${hour} ${padded}`;
}

/**
 * The voice reads only the characters of its `tokens.txt` and silently drops the rest (digits, `%`,
 * `€`), so "el 21 % de IVA" would be spoken as "el de IVA". Spells numbers, `%`, `€` and clock times
 * in Spanish and removes what the voice cannot pronounce.
 */
export function toolsSherpaNormalizeSpanishText(text: string, tokens: ReadonlySet<string>): string {
  const spelled = text
    .replace(
      CLOCK_TIME,
      (_, hours: string, minutes: string) => ` ${spellClockTime(hours, minutes)} `,
    )
    .replace(AMOUNT_IN_EUROS, (_, amount: string) => ` ${spellAmountInEuros(amount)} `)
    .replaceAll('%', ' por ciento ')
    .replaceAll('€', ' euros ')
    .replace(NUMBER, (match) => ` ${spellNumber(match)} `);

  return [...spelled]
    .map((character) => (tokens.has(character) ? character : ' '))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}
