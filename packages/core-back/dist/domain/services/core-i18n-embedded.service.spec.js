"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_i18n_embedded_service_1 = require("./core-i18n-embedded.service");
/**
 * Unit tests for the framework-level embedded-i18n-map contract. The `CoreGetLangsService` port
 * is stubbed directly (no `TestingModule`/DB needed).
 */
describe('CoreI18nEmbeddedService', () => {
    let service;
    const getLangsService = { get: jest.fn() };
    const activeLangs = [
        { isActive: true, iso6392: 'en' },
        { isActive: true, iso6392: 'es' },
        { isActive: false, iso6392: 'fr' },
    ];
    beforeEach(() => {
        jest.clearAllMocks();
        getLangsService.get.mockResolvedValue(activeLangs);
        service = new core_i18n_embedded_service_1.CoreI18nEmbeddedService(getLangsService);
    });
    describe('assertActiveLocales', () => {
        it('resolves without throwing when all locale keys are active', async () => {
            await expect(service.assertActiveLocales({ es: 'Etiqueta', en: 'Label' })).resolves.toBeUndefined();
        });
        it('throws BadRequestException naming a single inactive/unknown locale', async () => {
            await expect(service.assertActiveLocales({ es: 'Etiqueta', de: 'Etikett' })).rejects.toThrow(common_1.BadRequestException);
            await expect(service.assertActiveLocales({ es: 'Etiqueta', de: 'Etikett' })).rejects.toThrow(/de/);
        });
        it('throws BadRequestException listing every invalid locale', async () => {
            await expect(service.assertActiveLocales({ de: 'x', fr: 'y' })).rejects.toThrow(/de.*fr|fr.*de/);
        });
        it('is a no-op for null/undefined and does NOT query the language catalog', async () => {
            await expect(service.assertActiveLocales(null)).resolves.toBeUndefined();
            expect(getLangsService.get).not.toHaveBeenCalled();
            await expect(service.assertActiveLocales(undefined)).resolves.toBeUndefined();
            expect(getLangsService.get).not.toHaveBeenCalled();
        });
        it('resolves without throwing for an empty map and does NOT query the language catalog', async () => {
            await expect(service.assertActiveLocales({})).resolves.toBeUndefined();
            expect(getLangsService.get).not.toHaveBeenCalled();
        });
        it('names the field in the error message when fieldName is provided', async () => {
            await expect(service.assertActiveLocales({ de: 'x' }, 'labelI18n')).rejects.toThrow(/labelI18n/);
        });
        it('ignores catalog rows with a malformed shape instead of trusting them blindly', async () => {
            getLangsService.get.mockResolvedValue([
                { isActive: true, iso6392: 'en' },
                { isActive: true, iso6392: undefined },
                { isActive: 'true', iso6392: 'es' },
                {},
            ]);
            await expect(service.assertActiveLocales({ en: 'Hello' })).resolves.toBeUndefined();
            await expect(service.assertActiveLocales({ es: 'Hola' })).rejects.toThrow(common_1.BadRequestException);
        });
    });
    describe('computeSearchText', () => {
        it('joins and trims every value in the map', () => {
            expect(service.computeSearchText({ es: 'Hola', en: 'Hello' })).toBe('Hola Hello');
        });
        it('returns an empty string for a null/undefined map', () => {
            expect(service.computeSearchText(null)).toBe('');
            expect(service.computeSearchText(undefined)).toBe('');
        });
        it('trims a result with leading/trailing whitespace from empty-string values', () => {
            expect(service.computeSearchText({ es: '', en: 'Hello' })).toBe('Hello');
        });
    });
    describe('computeTranslatedLocales', () => {
        it("returns the map's locale keys", () => {
            expect(service.computeTranslatedLocales({ es: 'Hola', en: 'Hello' })).toEqual(['es', 'en']);
        });
        it('returns an empty array for a null/undefined map', () => {
            expect(service.computeTranslatedLocales(null)).toEqual([]);
            expect(service.computeTranslatedLocales(undefined)).toEqual([]);
        });
    });
    describe('resolveLabel', () => {
        it('returns the value for the requested locale when present', () => {
            expect(service.resolveLabel({ es: 'Hola', en: 'Hello' }, 'en')).toBe('Hello');
        });
        it('falls back to the first available locale when the requested one is absent', () => {
            expect(service.resolveLabel({ es: 'Hola', en: 'Hello' }, 'de')).toBe('Hola');
        });
        it('honors the translatedLocales order when provided', () => {
            expect(service.resolveLabel({ es: 'Hola', en: 'Hello' }, 'de', ['en', 'es'])).toBe('Hello');
        });
        it('returns an empty string for a null/undefined map', () => {
            expect(service.resolveLabel(null, 'es')).toBe('');
            expect(service.resolveLabel(undefined, 'es')).toBe('');
        });
        it('falls back instead of resolving an inherited Object.prototype member', () => {
            expect(service.resolveLabel({ es: 'Hola' }, 'constructor')).toBe('Hola');
        });
        it('falls back to the map keys when translatedLocales is an empty array', () => {
            expect(service.resolveLabel({ es: 'Hola' }, 'de', [])).toBe('Hola');
        });
        it('treats an empty-string value as absent and falls back to the next available locale', () => {
            expect(service.resolveLabel({ es: 'Hola', de: '' }, 'de')).toBe('Hola');
        });
    });
});
//# sourceMappingURL=core-i18n-embedded.service.spec.js.map