import { CoreGetLangsService } from './core-get-langs.service';
type I18nMap = Record<string, string> | null | undefined;
/**
 * Framework contract for an embedded i18n map (e.g. a `labelI18n` jsonb column): validates its
 * locale keys against the active system-language catalog and computes the derived
 * search/locales/display values consumed by generated write/read handlers.
 *
 * Depends only on the existing `CoreGetLangsService` port — no new provider wiring, no caching
 * layer of its own (the port's adapters already cache).
 */
export declare class CoreI18nEmbeddedService {
    private readonly getLangsService;
    constructor(getLangsService: CoreGetLangsService);
    /**
     * Rejects an i18n map whose locale keys are not all active system languages. A
     * null/undefined/empty map has nothing to validate and is a no-op — the language catalog is
     * NOT queried in that case. `fieldName`, when given, names the offending field in the thrown
     * message (useful when an aggregate validates several i18n fields and the error must say which
     * one failed).
     */
    assertActiveLocales(map: I18nMap, fieldName?: string): Promise<void>;
    /**
     * Whitespace-joined, trimmed concatenation of every value in the map — intended to be
     * persisted as the derived `<field>_i18n_search_text` column. A null/undefined map returns
     * the empty string.
     */
    computeSearchText(map: I18nMap): string;
    /**
     * Locale keys present in the map — the per-field input to the consumer's `translated_locales`
     * union. Computing that union across multiple i18n fields is the consuming handler/template's
     * responsibility, not this method's. A null/undefined map returns an empty array.
     */
    computeTranslatedLocales(map: I18nMap): string[];
    /**
     * Resolves the value for the requested locale, falling back to the first available locale
     * instead of returning an empty string when the requested one is absent or empty. The fallback
     * search order uses `translatedLocales` when it is a non-empty array, otherwise the map's own
     * keys. A null/undefined map returns the empty string.
     */
    resolveLabel(map: I18nMap, requestedLocale: string, translatedLocales?: string[] | null): string;
    private getActiveLocaleCodes;
}
export {};
//# sourceMappingURL=core-i18n-embedded.service.d.ts.map