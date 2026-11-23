import { toolsSherpaSpellInteger } from './tools-sherpa-spell-integer.function.js';

describe('toolsSherpaSpellInteger', () => {
  it.each([
    ['0', 'cero'],
    ['1', 'uno'],
    ['16', 'dieciséis'],
    ['21', 'veintiuno'],
    ['22', 'veintidós'],
    ['30', 'treinta'],
    ['31', 'treinta y uno'],
    ['100', 'cien'],
    ['101', 'ciento uno'],
    ['500', 'quinientos'],
    ['999', 'novecientos noventa y nueve'],
    ['1000', 'mil'],
    ['1001', 'mil uno'],
    ['2000', 'dos mil'],
    ['21000', 'veintiún mil'],
    ['31000', 'treinta y un mil'],
    ['101000', 'ciento un mil'],
    ['21000000', 'veintiún millones'],
    ['31000000', 'treinta y un millones'],
    ['4300', 'cuatro mil trescientos'],
    ['100000', 'cien mil'],
    ['1000000', 'un millón'],
    ['2500000', 'dos millones quinientos mil'],
    ['1000000000', 'mil millones'],
    ['007', 'siete'],
  ])('spells %s as «%s»', (digits, words) => {
    expect(toolsSherpaSpellInteger(digits)).toBe(words);
  });

  it('reads a number beyond twelve digits digit by digit', () => {
    expect(toolsSherpaSpellInteger('1234567890123')).toBe(
      'uno dos tres cuatro cinco seis siete ocho nueve cero uno dos tres',
    );
  });
});
