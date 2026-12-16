import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import en from '../../../i18n/en.json';
import es from '../../../i18n/es.json';
import { AppLanguage } from './app-language';
import { BundledTranslocoLoader } from './bundled-transloco-loader';
import { provideLang } from './provide-lang';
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

  it('have no empty values, at any depth', () => {
    for (const catalog of [en, es]) {
      const empty = flattenKeys(catalog).filter((path) => {
        const value = path
          .split('.')
          .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], catalog);
        return typeof value !== 'string' || value.trim() === '';
      });
      expect(empty).toEqual([]);
    }
  });

  // The server answers these with a `translation` key and parameters; a missing one shows the English message
  it.each([
    'stateMachineTransitionForbidden',
    'stateMachineManualTransitionNotFound',
    'stateMachineAutomaticTransitionNotFound',
    'stateMachineInitialStateMissing',
    'stateMachineNotRegistered',
  ])('declare the server error automation.error.%s', (key) => {
    expect(flattenKeys(en)).toContain(`automation.error.${key}`);
    expect(flattenKeys(es)).toContain(`automation.error.${key}`);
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

describe('AppLanguage', () => {
  // jsdom reports an English device (en-US), and `environment.lang` serves es and en
  async function setup() {
    TestBed.configureTestingModule({ providers: [...provideLang()] });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    return { language: TestBed.inject(AppLanguage), transloco: TestBed.inject(TranslocoService) };
  }

  it('starts in the language of the device', async () => {
    const { transloco } = await setup();

    expect(transloco.getActiveLang()).toBe('en');
  });

  it('loads the catalog before it switches, so no key is shown untranslated', async () => {
    const { language, transloco } = await setup();

    await expect(language.switchTo('es')).resolves.toBe(true);

    expect(transloco.getActiveLang()).toBe('es');
    expect(transloco.translate('Retry')).toBe(es.Retry);
  });

  it('keeps the current language when the installation does not serve the asked one', async () => {
    const { language, transloco } = await setup();

    await expect(language.switchTo('fr')).resolves.toBe(false);

    expect(transloco.getActiveLang()).toBe('en');
  });

  it('does not switch when the answer is no longer wanted by the time the catalog is loaded', async () => {
    const { language, transloco } = await setup();

    await expect(language.switchTo('es', () => false)).resolves.toBe(false);

    expect(transloco.getActiveLang()).toBe('en');
  });

  it('returns to the language of the device', async () => {
    const { language, transloco } = await setup();
    await language.switchTo('es');

    language.useDevice();

    expect(transloco.getActiveLang()).toBe('en');
  });
});
