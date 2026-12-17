/**
 * The fallback chain itself is tested in `@aurorajs.dev/core-front`. What stays here is the wiring
 * that belongs to the web application: the base language comes from `environment.lang.base`.
 */
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    lang: { base: 'es', fallback: 'es', langs: ['es', 'en'] },
  },
}));

import { environment } from 'environments/environment';
import { resolveI18nValue } from './resolve-i18n-value';

describe('resolveI18nValue (web wiring)', () => {
  beforeEach(() => {
    (environment as { lang: { base: string } }).lang.base = 'es';
  });

  it('falls back to environment.lang.base when the active language is missing', () => {
    expect(resolveI18nValue({ es: 'Hola', en: 'Hello' }, undefined, ['en'])).toBe('Hola');
  });

  it('follows a change of environment.lang.base', () => {
    (environment as { lang: { base: string } }).lang.base = 'en';

    expect(resolveI18nValue({ es: 'Hola', en: 'Hello' }, undefined, ['es'])).toBe('Hello');
  });
});
