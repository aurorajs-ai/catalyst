import en from '../../../i18n/en.json';
import es from '../../../i18n/es.json';
import { BundledTranslocoLoader } from './bundled-transloco-loader';
import { resolveInitialLang } from './resolve-initial-lang';

function flattenKeys(catalog: object, prefix = ''): string[] {
  return Object.entries(catalog).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'object' && value !== null ? flattenKeys(value, path) : [path];
  });
}

describe('translation catalogs', () => {
  it('declare the same keys in Spanish and English', () => {
    expect(flattenKeys(en).sort()).toEqual(flattenKeys(es).sort());
  });

  it('have no empty values', () => {
    for (const catalog of [en, es]) {
      expect(Object.values(catalog).filter((value) => value === '')).toEqual([]);
    }
  });
});

describe('resolveInitialLang', () => {
  const available = ['es', 'en'];

  it('uses the language of the device when it is available', () => {
    expect(resolveInitialLang('en-GB', available, 'es')).toBe('en');
  });

  it('keeps only the primary subtag, case-insensitively', () => {
    expect(resolveInitialLang('ES-es', available, 'en')).toBe('es');
  });

  it('falls back when the device language is not available', () => {
    expect(resolveInitialLang('fr-FR', available, 'es')).toBe('es');
  });
});

describe('BundledTranslocoLoader', () => {
  const loader = new BundledTranslocoLoader();

  it('returns the packaged catalog of each language without a network request', async () => {
    expect(await loader.getTranslation('en')).toEqual(en);
    expect(await loader.getTranslation('es')).toEqual(es);
  });
});
