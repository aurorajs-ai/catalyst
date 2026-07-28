"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CoreI18nEmbeddedService = void 0;
const common_1 = require("@nestjs/common");
const core_get_langs_service_1 = require("./core-get-langs.service");
/**
 * Own-property check for a locale key. Guards `resolveLabel` against resolving an inherited
 * `Object.prototype` member (e.g. `requestedLocale: 'constructor'`) as if it were a translation.
 */
function hasOwnLocale(map, locale) {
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
let CoreI18nEmbeddedService = class CoreI18nEmbeddedService {
    constructor(getLangsService) {
        this.getLangsService = getLangsService;
    }
    /**
     * Rejects an i18n map whose locale keys are not all active system languages. A
     * null/undefined/empty map has nothing to validate and is a no-op — the language catalog is
     * NOT queried in that case. `fieldName`, when given, names the offending field in the thrown
     * message (useful when an aggregate validates several i18n fields and the error must say which
     * one failed).
     */
    async assertActiveLocales(map, fieldName) {
        const locales = map ? Object.keys(map) : [];
        if (locales.length === 0)
            return;
        const activeLocales = await this.getActiveLocaleCodes();
        const invalidLocales = locales.filter((locale) => !activeLocales.has(locale));
        if (invalidLocales.length > 0) {
            throw new common_1.BadRequestException(`${fieldName ?? 'i18n map'} contains locale(s) not in the active system-language list: ${invalidLocales.join(', ')}`);
        }
    }
    /**
     * Whitespace-joined, trimmed concatenation of every value in the map — intended to be
     * persisted as the derived `<field>_i18n_search_text` column. A null/undefined map returns
     * the empty string.
     */
    computeSearchText(map) {
        if (!map)
            return '';
        return Object.values(map).join(' ').trim();
    }
    /**
     * Locale keys present in the map — the per-field input to the consumer's `translated_locales`
     * union. Computing that union across multiple i18n fields is the consuming handler/template's
     * responsibility, not this method's. A null/undefined map returns an empty array.
     */
    computeTranslatedLocales(map) {
        if (!map)
            return [];
        return Object.keys(map);
    }
    /**
     * Resolves the value for the requested locale, falling back to the first available locale
     * instead of returning an empty string when the requested one is absent or empty. The fallback
     * search order uses `translatedLocales` when it is a non-empty array, otherwise the map's own
     * keys. A null/undefined map returns the empty string.
     */
    resolveLabel(map, requestedLocale, translatedLocales) {
        if (!map)
            return '';
        if (hasOwnLocale(map, requestedLocale) && map[requestedLocale])
            return map[requestedLocale];
        const fallbackLocales = translatedLocales?.length ? translatedLocales : Object.keys(map);
        const fallbackLocale = fallbackLocales.find((locale) => hasOwnLocale(map, locale) && map[locale]);
        return fallbackLocale ? map[fallbackLocale] : '';
    }
    async getActiveLocaleCodes() {
        const langs = await this.getLangsService.get();
        return new Set(langs
            .filter((lang) => lang?.isActive === true && typeof lang?.iso6392 === 'string')
            .map((lang) => lang.iso6392));
    }
};
exports.CoreI18nEmbeddedService = CoreI18nEmbeddedService;
exports.CoreI18nEmbeddedService = CoreI18nEmbeddedService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_get_langs_service_1.CoreGetLangsService])
], CoreI18nEmbeddedService);
//# sourceMappingURL=core-i18n-embedded.service.js.map