import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { QueryStatement } from '../../domain/index.js';
import { CoreSearchKeyLang } from '../../domain/types/index.js';
import { CoreAddI18nConstraintService } from './core-add-i18n-constraint.service.js';

const langs = [
  {
    id: '94c893c1-3eb7-4f22-a878-b405c6d42e09',
    name: 'Deutsch',
    image: 'de',
    iso6392: 'de',
    iso6393: 'deu',
    ietf: 'de-DE',
    customCode: null,
    dir: 'RTL',
    sort: 0,
    isActive: false,
  },
  {
    id: '7c4754e7-3363-48ca-af99-632522226b51',
    name: 'English',
    image: 'us',
    iso6392: 'en',
    iso6393: 'eng',
    ietf: 'en-US',
    customCode: null,
    dir: 'RTL',
    sort: 0,
    isActive: false,
  },
  {
    id: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a',
    name: 'Español',
    image: 'es',
    iso6392: 'es',
    iso6393: 'spa',
    ietf: 'es-ES',
    customCode: null,
    dir: 'RTL',
    sort: 1,
    isActive: true,
  },
  {
    id: '47ecef11-3d7d-426b-967d-31f2f737b65c',
    name: 'Français',
    image: 'fr',
    iso6392: 'fr',
    iso6393: 'fra',
    ietf: 'fr-FR',
    customCode: null,
    dir: 'RTL',
    sort: 0,
    isActive: false,
  },
];

describe('CoreAddI18nConstraintService', () => {
  let service: CoreAddI18nConstraintService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [CacheModule.register()],
      providers: [
        CoreAddI18nConstraintService,
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: (key: string) => (key === 'common/langs' ? langs : null),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => (key === 'APP_FALLBACK_LANG' ? 'es' : ''),
          },
        },
      ],
    }).compile();

    service = module.get<CoreAddI18nConstraintService>(CoreAddI18nConstraintService);
  });

  describe('main', () => {
    test('CoreAddI18nConstraintService should be defined', () => {
      expect(service).toBeDefined();
    });

    test('should return an QueryStatement with uuid lang pass by parameter', async () => {
      expect(
        await service.add({}, 'i18NRelation', '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a', {
          searchKeyLang: CoreSearchKeyLang.ID,
        }),
      ).toEqual({
        relations: {
          i18NRelation: {
            where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } },
          },
        },
      });
    });

    test('should return an QueryStatement with iso6392 lang pass by parameter', async () => {
      expect(await service.add({}, 'i18NRelation', 'es')).toEqual({
        relations: {
          i18NRelation: {
            where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } },
          },
        },
      });
    });

    test('should return an QueryStatement with iso6392 lang pass by parameter (2)', async () => {
      expect(await service.add({}, 'i18NRelation', 'en')).toEqual({
        relations: {
          i18NRelation: {
            where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } },
          },
        },
      });
    });

    test('should return an QueryStatement with undefined lang pass by parameter and take default lang', async () => {
      expect(await service.add({}, 'i18NRelation', 'xx')).toEqual({
        relations: {
          i18NRelation: {
            where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } },
          },
        },
      });
    });

    test('should return an QueryStatement without lang constraint', async () => {
      expect(await service.add({}, 'i18NRelation', '*')).toEqual({
        relations: { i18NRelation: true },
      });
    });
  });

  // i18n-table-through-relations (T-182): the second argument gains dotted-path
  // semantics. Every case here must fail if the relation walk is broken — no
  // mock of `add` itself.
  describe('dotted relation path — language-filtered companion load through a relation', () => {
    test('nested path on an empty constraint creates the intermediate node', async () => {
      expect(
        await service.add({}, 'country.countryI18n', 'en', {
          searchKeyLang: CoreSearchKeyLang.ISO6392,
        }),
      ).toEqual({
        relations: {
          country: {
            relations: {
              countryI18n: { where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } } },
            },
          },
        },
      });
    });

    test('a client relation given as `true` is turned into an object node that still loads it', async () => {
      const constraint: QueryStatement = { relations: { country: true } };

      expect(await service.add(constraint, 'country.countryI18n', 'en')).toEqual({
        relations: {
          country: {
            relations: {
              countryI18n: { where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } } },
            },
          },
        },
      });
    });

    test('an explicit intermediate node is extended, never replaced', async () => {
      const constraint = {
        relations: {
          country: { where: { isActive: { eq: true } } },
        },
      };

      expect(await service.add(constraint, 'country.countryI18n', 'en')).toEqual({
        relations: {
          country: {
            where: { isActive: { eq: true } },
            relations: {
              countryI18n: { where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } } },
            },
          },
        },
      });
    });

    test('an existing companion node under the relation is kept exactly as it was', async () => {
      const constraint = {
        relations: {
          country: { relations: { countryI18n: { where: { langId: { eq: 'already-set' } } } } },
        },
      };

      expect(await service.add(constraint, 'country.countryI18n', 'en')).toEqual({
        relations: {
          country: { relations: { countryI18n: { where: { langId: { eq: 'already-set' } } } } },
        },
      });
    });

    test('* loads every translation row under the nested relation', async () => {
      expect(await service.add({}, 'country.countryI18n', '*')).toEqual({
        relations: { country: { relations: { countryI18n: true } } },
      });
    });

    test('an unknown Content-Language header falls back to APP_FALLBACK_LANG, nested', async () => {
      expect(await service.add({}, 'country.countryI18n', 'xx')).toEqual({
        relations: {
          country: {
            relations: {
              countryI18n: { where: { langId: { eq: '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a' } } },
            },
          },
        },
      });
    });

    test('a root key with no dot is byte-identical to the pre-existing behaviour', async () => {
      expect(await service.add({}, 'countryI18n', 'en')).toEqual({
        relations: {
          countryI18n: { where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } } },
        },
      });
    });
  });
});
