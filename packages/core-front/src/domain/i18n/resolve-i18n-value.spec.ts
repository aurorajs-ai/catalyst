/**
 * Tests for resolveI18nValue.
 *
 * Resolves the display value of an embedded-i18n map (`<field>I18n`) by locale,
 * following the fallback chain: active language -> panel base language ->
 * first translated locale of the row -> empty string. Pure with respect to
 * Transloco: the caller resolves `activeLang` and passes the base language in.
 */
import { resolveI18nValue } from './resolve-i18n-value';

describe('resolveI18nValue', () => {
  it('returns the active language value when present in the map', () => {
    const map = { es: 'Hola', en: 'Hello' };

    const result = resolveI18nValue(map, 'en', 'es', ['es', 'en']);

    expect(result).toBe('Hello');
  });

  it('falls back to the panel base language when the active language is missing', () => {
    const map = { es: 'Hola' };

    const result = resolveI18nValue(map, 'en', 'es', ['es']);

    expect(result).toBe('Hola');
  });

  it('falls back directly to the panel base language when activeLang is undefined', () => {
    const map = { es: 'Hola', en: 'Hello' };

    const result = resolveI18nValue(map, undefined, 'es', ['en']);

    expect(result).toBe('Hola');
  });

  it('uses the base language it is given, not a fixed one', () => {
    const map = { es: 'Hola', en: 'Hello' };

    const result = resolveI18nValue(map, undefined, 'en', ['es']);

    expect(result).toBe('Hello');
  });

  it('falls back to the first translated locale when both active and base are missing', () => {
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', 'fr', ['de']);

    expect(result).toBe('Hallo');
  });

  it('returns an empty string when active, base, and translatedLocales all miss', () => {
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', 'fr', ['pt']);

    expect(result).toBe('');
  });

  it('returns an empty string when the map is null', () => {
    const result = resolveI18nValue(null, 'en', 'es', ['es']);

    expect(result).toBe('');
  });

  it('returns an empty string when the map is undefined', () => {
    const result = resolveI18nValue(undefined, 'en', 'es', ['es']);

    expect(result).toBe('');
  });

  it('returns an empty string when translatedLocales is undefined and active/base both miss', () => {
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', 'fr', undefined);

    expect(result).toBe('');
  });

  it('returns an empty string when translatedLocales is an empty array and active/base both miss', () => {
    const map = { de: 'Hallo' };

    const result = resolveI18nValue(map, 'en', 'fr', []);

    expect(result).toBe('');
  });
});
