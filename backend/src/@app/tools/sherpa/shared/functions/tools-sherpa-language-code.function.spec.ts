import { toolsSherpaLanguageCode } from './tools-sherpa-language-code.function.js';

describe('toolsSherpaLanguageCode', () => {
  it.each([
    ['es', 'es'],
    ['es-ES', 'es'],
    ['es_MX', 'es'],
    ['EN', 'en'],
  ])('reduces %s to its primary subtag %s', (lang, expected) => {
    expect(toolsSherpaLanguageCode(lang)).toBe(expected);
  });
});
