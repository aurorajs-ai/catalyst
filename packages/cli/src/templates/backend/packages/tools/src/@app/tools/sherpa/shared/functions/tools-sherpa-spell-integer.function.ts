const UNITS = [
  'cero',
  'uno',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
  'once',
  'doce',
  'trece',
  'catorce',
  'quince',
  'dieciséis',
  'diecisiete',
  'dieciocho',
  'diecinueve',
  'veinte',
  'veintiuno',
  'veintidós',
  'veintitrés',
  'veinticuatro',
  'veinticinco',
  'veintiséis',
  'veintisiete',
  'veintiocho',
  'veintinueve',
];
const TENS = [
  '',
  '',
  '',
  'treinta',
  'cuarenta',
  'cincuenta',
  'sesenta',
  'setenta',
  'ochenta',
  'noventa',
];
const HUNDREDS = [
  '',
  'ciento',
  'doscientos',
  'trescientos',
  'cuatrocientos',
  'quinientos',
  'seiscientos',
  'setecientos',
  'ochocientos',
  'novecientos',
];
// Beyond this the scale words ("billón") stop matching plain division: such a number is an identifier.
const MAX_SPELLED_DIGITS = 12;

function below100(n: number): string {
  if (n < UNITS.length) return UNITS[n];
  const unit = n % 10;
  return unit === 0 ? TENS[n / 10] : `${TENS[Math.floor(n / 10)]} y ${UNITS[unit]}`;
}

function below1000(n: number): string {
  if (n === 100) return 'cien';
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return below100(rest);
  return rest === 0 ? HUNDREDS[hundreds] : `${HUNDREDS[hundreds]} ${below100(rest)}`;
}

/** "veintiuno" becomes "veintiún" before a scale word ("veintiún mil"); the rest is unchanged. */
const beforeScale = (words: string): string => words.replace(/uno$/, 'ún');

function spell(n: number): string {
  if (n < 1000) return below1000(n);

  const parts: string[] = [];
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;

  if (millions > 0) {
    parts.push(millions === 1 ? 'un millón' : `${beforeScale(spell(millions))} millones`);
  }
  if (thousands > 0) {
    parts.push(thousands === 1 ? 'mil' : `${beforeScale(spell(thousands))} mil`);
  }
  if (rest > 0) {
    parts.push(below1000(rest));
  }
  return parts.join(' ');
}

/** Spanish words for a non-negative integer given as digits; a longer one is read digit by digit. */
export function toolsSherpaSpellInteger(digits: string): string {
  const trimmed = digits.replace(/^0+(?=\d)/, '');

  if (trimmed.length > MAX_SPELLED_DIGITS) {
    return [...trimmed].map((digit) => UNITS[Number(digit)]).join(' ');
  }
  return spell(Number(trimmed));
}
