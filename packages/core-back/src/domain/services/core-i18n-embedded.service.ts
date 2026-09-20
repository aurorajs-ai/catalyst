import { BadRequestException, Injectable } from '@nestjs/common';
import { CoreGetLangsService } from './core-get-langs.service.js';

/**
 * Minimal structural type read off a `CoreGetLangsService.get<T>()` row: only the two fields
 * this service actually reads. Adapters are expected to serve rows structurally compatible with
 * this shape (`isActive` a boolean, `iso6392` a string); rows that don't match are ignored rather
 * than trusted, since the port itself gives no shape guarantee (`get<T = any>()`).
 */
interface CoreI18nLang {
  isActive: boolean;
  iso6392: string;
}

type I18nMap = Record<string, string> | null | undefined;

/**
 * Own-property check for a locale key. Guards `resolveLabel` against resolving an inherited
 * `Object.prototype` member (e.g. `requestedLocale: 'constructor'`) as if it were a translation.
 */
function hasOwnLocale(map: Record<string, string>, locale: string): boolean {
  return Object.prototype.hasOwnProperty.call(map, locale);
}

/**
 * Framework contract for an embedded i18n map (e.g. a `labelI18n` jsonb column): validates its
 * locale keys against the active system-language catalog and computes the derived
 * search/locales/display values consumed by generated write/read handlers.
 *
 * Depends only on the existing `CoreGetLangsService` port — no new provider wiring, no caching
 * layer of its own (the port's adapters already cache).
 */
@Injectable()
export class CoreI18nEmbeddedService {
  constructor(private readonly getLangsService: CoreGetLangsService) {}

  /**
   * Rejects an i18n map whose locale keys are not all active system languages. A
   * null/undefined/empty map has nothing to validate and is a no-op — the language catalog is
   * NOT queried in that case. `fieldName`, when given, names the offending field in the thrown
   * message (useful when an aggregate validates several i18n fields and the error must say which
   * one failed).
   */
  async assertActiveLocales(map: I18nMap, fieldName?: string): Promise<void> {
    const locales = map ? Object.keys(map) : [];
    if (locales.length === 0) return;

    const activeLocales = await this.getActiveLocaleCodes();
    const invalidLocales = locales.filter((locale) => !activeLocales.has(locale));

    if (invalidLocales.length > 0) {
      throw new BadRequestException(
        `${fieldName ?? 'i18n map'} contains locale(s) not in the active system-language list: ${invalidLocales.join(', ')}`,
      );
    }
  }

  /**
   * Whitespace-joined, trimmed concatenation of every value in the map — intended to be
   * persisted as the derived `<field>_i18n_search_text` column. A null/undefined map returns
   * the empty string.
   */
  computeSearchText(map: I18nMap): string {
    if (!map) return '';
    return Object.values(map).join(' ').trim();
  }

  /**
   * Locale keys present in the map — the per-field input to the consumer's `translated_locales`
   * union. Computing that union across multiple i18n fields is the consuming handler/template's
   * responsibility, not this method's. A null/undefined map returns an empty array.
   */
  computeTranslatedLocales(map: I18nMap): string[] {
    if (!map) return [];
    return Object.keys(map);
  }

  /**
   * Resolves the value for the requested locale, falling back to the first available locale
   * instead of returning an empty string when the requested one is absent or empty. The fallback
   * search order uses `translatedLocales` when it is a non-empty array, otherwise the map's own
   * keys. A null/undefined map returns the empty string.
   */
  resolveLabel(map: I18nMap, requestedLocale: string, translatedLocales?: string[] | null): string {
    if (!map) return '';
    if (hasOwnLocale(map, requestedLocale) && map[requestedLocale]) return map[requestedLocale];

    const fallbackLocales = translatedLocales?.length ? translatedLocales : Object.keys(map);
    const fallbackLocale = fallbackLocales.find(
      (locale) => hasOwnLocale(map, locale) && map[locale],
    );

    return fallbackLocale ? map[fallbackLocale] : '';
  }

  private async getActiveLocaleCodes(): Promise<Set<string>> {
    const langs = await this.getLangsService.get<CoreI18nLang>();
    return new Set(
      langs
        .filter((lang) => lang?.isActive === true && typeof lang?.iso6392 === 'string')
        .map((lang) => lang.iso6392),
    );
  }
}
