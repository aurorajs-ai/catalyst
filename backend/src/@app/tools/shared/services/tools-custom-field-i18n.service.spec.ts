import { CoreLang, CoreLangDir } from '@api/graphql';
import { CoreGetLangsService } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsCustomFieldI18nService } from './tools-custom-field-i18n.service';

/**
 * Unit tests for the shared i18n-of-data helper consumed by the custom-field-group,
 * custom-field-definition, and custom-field-option create/update handlers (design.md D3,
 * spec `custom-fields` — "Convención de i18n de datos").
 */
describe('ToolsCustomFieldI18nService', () => {
  let service: ToolsCustomFieldI18nService;
  const activeLangs: CoreLang[] = [
    {
      id: 'lang-en',
      name: 'English',
      image: 'us',
      iso6392: 'en',
      iso6393: 'eng',
      ietf: 'en-US',
      customCode: null,
      dir: CoreLangDir.LTR,
      sort: 0,
      isActive: true,
    },
    {
      id: 'lang-es',
      name: 'Español',
      image: 'es',
      iso6392: 'es',
      iso6393: 'spa',
      ietf: 'es-ES',
      customCode: null,
      dir: CoreLangDir.LTR,
      sort: 1,
      isActive: true,
    },
    {
      id: 'lang-fr',
      name: 'Français',
      image: 'fr',
      iso6392: 'fr',
      iso6393: 'fra',
      ietf: 'fr-FR',
      customCode: null,
      dir: CoreLangDir.LTR,
      sort: 2,
      isActive: false,
    },
  ];
  const getLangsService = { get: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    getLangsService.get.mockResolvedValue(activeLangs);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldI18nService,
        { provide: CoreGetLangsService, useValue: getLangsService },
      ],
    }).compile();

    service = moduleRef.get(ToolsCustomFieldI18nService);
  });

  describe('assertActiveLocales', () => {
    it('accepts a labelI18n whose keys are all active locales', async () => {
      await expect(
        service.assertActiveLocales({ en: 'Shipping', es: 'Envío' }),
      ).resolves.toBeUndefined();
    });

    it('rejects a labelI18n locale key outside the active lang list', async () => {
      await expect(service.assertActiveLocales({ en: 'Shipping', de: 'Versand' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects a labelI18n locale key that exists but is inactive', async () => {
      await expect(
        service.assertActiveLocales({ en: 'Shipping', fr: 'Expédition' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('accepts a null/undefined labelI18n (nothing to validate)', async () => {
      await expect(service.assertActiveLocales(null)).resolves.toBeUndefined();
      await expect(service.assertActiveLocales(undefined)).resolves.toBeUndefined();
    });
  });

  describe('computeTranslatedLocales', () => {
    it('returns the locale codes actually present in labelI18n', () => {
      expect(service.computeTranslatedLocales({ en: 'Shipping', es: 'Envío' })).toEqual([
        'en',
        'es',
      ]);
    });

    it('returns an empty array for a null/undefined/empty labelI18n', () => {
      expect(service.computeTranslatedLocales(null)).toEqual([]);
      expect(service.computeTranslatedLocales(undefined)).toEqual([]);
      expect(service.computeTranslatedLocales({})).toEqual([]);
    });
  });

  describe('computeSearchText', () => {
    it('concatenates the plain text of every locale present in labelI18n', () => {
      const searchText = service.computeSearchText({ en: 'Red', es: 'Rojo' });
      expect(searchText).toContain('Red');
      expect(searchText).toContain('Rojo');
    });

    it('returns an empty string for a null/undefined/empty labelI18n', () => {
      expect(service.computeSearchText(null)).toBe('');
      expect(service.computeSearchText(undefined)).toBe('');
      expect(service.computeSearchText({})).toBe('');
    });
  });

  describe('resolveLabel', () => {
    it('returns the exact match when the requested locale is present', () => {
      const label = service.resolveLabel({ en: 'Shipping', es: 'Envío' }, 'es', ['en', 'es']);
      expect(label).toBe('Envío');
    });

    it('falls back to an available locale in translatedLocales when the requested one is absent', () => {
      const label = service.resolveLabel({ en: 'Shipping' }, 'es', ['en']);
      expect(label).toBe('Shipping');
      expect(label).not.toBe('');
    });

    it('falls back to a key present in labelI18n when translatedLocales is not supplied', () => {
      const label = service.resolveLabel({ en: 'Shipping' }, 'es');
      expect(label).toBe('Shipping');
    });

    it('returns an empty string only when there is genuinely no translation at all', () => {
      expect(service.resolveLabel(null, 'es')).toBe('');
      expect(service.resolveLabel({}, 'es', [])).toBe('');
    });
  });
});
