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
    ['1.234,56', 'mil doscientos treinta y cuatro coma cincuenta y seis'],
    [
      '12.345.678,9',
      'doce millones trescientos cuarenta y cinco mil seiscientos setenta y ocho coma nueve',
    ],
    ['31000', 'treinta y un mil'],
  ])('spells the number %s', (text, expected) => {
    expect(normalize(text)).toBe(expected);
  });

  it.each([
    ['21 %', 'veintiuno por ciento'],
    ['21%', 'veintiuno por ciento'],
    ['5 €', 'cinco euros'],
    ['5€', 'cinco euros'],
    ['21,5 %', 'veintiuno coma cinco por ciento'],
    ['31 %', 'treinta y uno por ciento'],
    ['21 €', 'veintiún euros'],
    ['31 €', 'treinta y un euros'],
    ['1 €', 'un euro'],
    ['1€', 'un euro'],
    ['21.000 €', 'veintiún mil euros'],
    ['1.234,56 €', 'mil doscientos treinta y cuatro coma cincuenta y seis euros'],
    ['1,5 €', 'uno coma cinco euros'],
    ['1.000.000 €', 'un millón de euros'],
    ['2.000.000 €', 'dos millones de euros'],
    ['1000000 €', 'un millón de euros'],
    ['1.500.000 €', 'un millón quinientos mil euros'],
    ['4.300 €', 'cuatro mil trescientos euros'],
    ['3.000.000,50 €', 'tres millones coma cincuenta euros'],
  ])('spells the symbol in %s', (text, expected) => {
    expect(normalize(text)).toBe(expected);
  });

  it.each([
    ['10:30', 'diez treinta'],
    ['10:00', 'diez en punto'],
    ['9:05', 'nueve cero cinco'],
    ['1:15', 'una quince'],
    ['21:00', 'veintiuna en punto'],
    ['21:30', 'veintiuna treinta'],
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

  describe('letters missing from the voice tokens', () => {
    const TOKENS_WITHOUT_CAPITAL_I: ReadonlySet<string> = new Set(
      [...TOKENS].filter((token) => token !== 'I'),
    );
    const normalizeWithoutCapitalI = (text: string): string =>
      toolsSherpaNormalizeSpanishText(text, TOKENS_WITHOUT_CAPITAL_I);

    it('keeps the lowercase form of a capital the voice lacks', () => {
      expect(normalizeWithoutCapitalI('El IVA es del 21 %.')).toBe(
        'El iVA es del veintiuno por ciento .',
      );
      expect(normalizeWithoutCapitalI('Ir a Inicio')).toBe('ir a inicio');
      expect(normalizeWithoutCapitalI('IAM › Cuentas')).toBe('iAM Cuentas');
    });

    it('still removes a character with no in-set lowercase form', () => {
      expect(normalizeWithoutCapitalI('a/b ¿Sí?')).toBe('a b Sí?');
    });
  });
});
