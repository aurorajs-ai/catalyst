import { Service } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';

const CATALOGS: Record<string, () => Promise<{ default: Translation }>> = {
  es: () => import('../../../i18n/es.json'),
  en: () => import('../../../i18n/en.json'),
};

/**
 * Catalogs are bundled modules, not HTTP assets: a native application must translate with no
 * network connection.
 */
@Service()
export class BundledTranslocoLoader implements TranslocoLoader {
  async getTranslation(lang: string): Promise<Translation> {
    const load = CATALOGS[lang];
    if (!load) throw new Error(`No translation catalog bundled for "${lang}"`);
    return (await load()).default;
  }
}
