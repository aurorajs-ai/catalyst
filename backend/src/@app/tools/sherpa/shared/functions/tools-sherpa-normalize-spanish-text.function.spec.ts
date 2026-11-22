import { toolsSherpaNormalizeSpanishText } from './tools-sherpa-normalize-spanish-text.function.js';

const LETTERS = 'abcdefghijklmnopqrstuvwxyzáéíóúüñ';
const TOKENS: ReadonlySet<string> = new Set([
  ...LETTERS,
  ...LETTERS.toUpperCase(),
  ..." ,.?!:;-()'",
]);
const normalize = (text: string): string => toolsSherpaNormalizeSpanishText(text, TOKENS);

describe('toolsSherpaNormalizeSpanishText', () => {
  it.each([
    ['4300', 'cuatro mil trescientos'],
    ['4.300', 'cuatro mil trescientos'],
    ['1.234.567', 'un millón doscientos treinta y cuatro mil quinientos sesenta y siete'],
    ['21,5', 'veintiuno coma cinco'],
    ['3.5', 'tres coma cinco'],
    ['0,05', 'cero coma cero cinco'],
    ['3,14', 'tres coma catorce'],
  ])('spells the number %s', (text, expected) => {
    expect(normalize(text)).toBe(expected);
  });

  it.each([
    ['21 %', 'veintiuno por ciento'],
    ['21%', 'veintiuno por ciento'],
    ['5 €', 'cinco euros'],
    ['5€', 'cinco euros'],
    ['21,5 %', 'veintiuno coma cinco por ciento'],
  ])('spells the symbol in %s', (text, expected) => {
    expect(normalize(text)).toBe(expected);
  });

  it.each([
    ['10:30', 'diez treinta'],
    ['10:00', 'diez en punto'],
    ['9:05', 'nueve cero cinco'],
    ['1:15', 'una quince'],
    ['23:45', 'veintitrés cuarenta y cinco'],
  ])('spells the clock time %s', (text, expected) => {
    expect(normalize(text)).toBe(expected);
  });

  it('normalizes the sentence the spike measured', () => {
    expect(normalize('La cuenta 4300 recoge el 21 % de IVA.')).toBe(
      'La cuenta cuatro mil trescientos recoge el veintiuno por ciento de IVA.',
    );
  });

  it('removes the characters outside the voice tokens', () => {
    expect(normalize('¿Qué hora es?')).toBe('Qué hora es?');
    expect(normalize('**Hola** mundo')).toBe('Hola mundo');
    expect(normalize('ver a/b')).toBe('ver a b');
  });

  it('collapses the whitespace left behind and trims the ends', () => {
    expect(normalize('  uno \n\n  dos  ')).toBe('uno dos');
  });

  it('returns an empty string when nothing speakable is left', () => {
    expect(normalize('***')).toBe('');
  });

  it('keeps a text without digits or symbols unchanged', () => {
    expect(normalize('Hola, soy el asistente de Aurora.')).toBe(
      'Hola, soy el asistente de Aurora.',
    );
  });
});
