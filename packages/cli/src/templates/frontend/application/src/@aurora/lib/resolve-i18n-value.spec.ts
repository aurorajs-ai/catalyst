/**
 * Tests for resolveI18nValue.
 *
 * Resolves the display value of an embedded-i18n map (`<field>I18n`) by locale,
 * following the fallback chain: active language -> panel base language ->
 * first translated locale of the row -> empty string. Pure with respect to
 * Transloco: the caller resolves `activeLang` and passes it in; this helper
 * only reads `environment.lang.base` for the second link of the chain.
 */
import { vi } from 'vitest';

// vi.mock is hoisted so the factory must be self-contained.
// We export the mock object via a module-level variable that the factory closes over,
// then mutate it per-test to simulate different panel base languages.
vi.mock('environments/environment', () => ({
  environment: {
    lang: { base: 'es', fallback: 'es', langs: ['es', 'en'] },
  },
}));

// Import AFTER mock is set up so the helper's closure uses the mock object.
import { environment } from 'environments/environment';
import { resolveI18nValue } from './resolve-i18n-value';

describe('resolveI18nValue', () => {
  beforeEach(() => {
    (environment as { lang: { base: string } }).lang.base = 'es';
  });

  it('returns the active language value when present in the map', () => {
    const map = { es: 'Hola', en: 'Hello' };

    const result = resolveI18nValue(map, 'en', ['es', 'en']);

    expect(result).toBe('Hello');
  });

  it('falls back to the panel base language when the active language is missing', () => {
    const map = { es: 'Hola' };

    const result = resolveI18nValue(map, 'en', ['es']);

    expect(result).toBe('Hola');
  });

  it('falls back directly to the panel base language when activeLang is undefined', () => {
    const map = { es: 'Hola', en: 'Hello' };

    const result = resolveI18nValue(map, undefined, ['en']);

    expect(result).toBe('Hola');
  });

  it('falls back to the first translated locale when both active and base are missing', () => {
    (environment as { lang: { base: string } }).lang.base = 'fr';
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', ['de']);

    expect(result).toBe('Hallo');
  });

  it('returns an empty string when active, base, and translatedLocales all miss', () => {
    (environment as { lang: { base: string } }).lang.base = 'fr';
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', ['pt']);

    expect(result).toBe('');
  });

  it('returns an empty string when the map is null', () => {
    const result = resolveI18nValue(null, 'en', ['es']);

    expect(result).toBe('');
  });

  it('returns an empty string when the map is undefined', () => {
    const result = resolveI18nValue(undefined, 'en', ['es']);

    expect(result).toBe('');
  });

  it('returns an empty string when translatedLocales is undefined and active/base both miss', () => {
    (environment as { lang: { base: string } }).lang.base = 'fr';
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', undefined);

    expect(result).toBe('');
  });

  it('returns an empty string when translatedLocales is an empty array and active/base both miss', () => {
    (environment as { lang: { base: string } }).lang.base = 'fr';
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', []);

    expect(result).toBe('');
  });
});
