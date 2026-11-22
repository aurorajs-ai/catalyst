import { toolsElevenLabsLanguageCode } from './tools-elevenlabs-language-code.function.js';

describe('toolsElevenLabsLanguageCode', () => {
  it.each([
    ['en', 'en'],
    ['es-ES', 'es'],
    ['pt_BR', 'pt'],
    ['EN', 'en'],
  ])('maps %s to its primary subtag %s', (lang, expected) => {
    expect(toolsElevenLabsLanguageCode(lang)).toBe(expected);
  });

  it.each(['', 'x', '123', 'not a language'])(
    'omits %j so the provider detects the language',
    (lang) => {
      expect(toolsElevenLabsLanguageCode(lang)).toBeUndefined();
    },
  );
});
