import { matchesAllWords, normalizeForMatch } from './command-palette-matcher';

describe('normalizeForMatch', () => {
  it('strips diacritics, lowercases and splits on whitespace', () => {
    expect(normalizeForMatch('  Configuración  DEL   Sistema ')).toEqual([
      'configuracion',
      'del',
      'sistema',
    ]);
  });

  it('returns no words for blank text', () => {
    expect(normalizeForMatch('   ')).toEqual([]);
  });
});

describe('matchesAllWords', () => {
  it('matches without diacritics', () => {
    expect(matchesAllWords('Configuración', 'configuracion')).toBe(true);
  });

  it('ignores case', () => {
    expect(matchesAllWords('Configuración', 'CONFIGURACION')).toBe(true);
  });

  it('requires every word, in any order, as a substring', () => {
    expect(matchesAllWords('Crear una clave-valor', 'crear clave')).toBe(true);
    expect(matchesAllWords('Crear una clave-valor', 'valor crear')).toBe(true);
    expect(matchesAllWords('Crear una cuenta', 'crear clave')).toBe(false);
  });

  it('matches nothing for blank text', () => {
    expect(matchesAllWords('Configuración', '')).toBe(false);
    expect(matchesAllWords('Configuración', '   ')).toBe(false);
  });
});
