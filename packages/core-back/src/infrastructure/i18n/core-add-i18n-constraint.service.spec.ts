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

  // The second argument carries dotted-path semantics. Every case here must
  // fail if the relation walk is broken — no mock of `add` itself.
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

    test('a root key with no dot adds the companion relation at the root', async () => {
      expect(await service.add({}, 'countryI18n', 'en')).toEqual({
        relations: {
          countryI18n: { where: { langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' } } },
        },
      });
    });
  });

  // Design D2-D4 (openspec/changes/i18n-table-search-and-sort). Every case
  // must fail if the rewrite logic breaks — no mock of the method itself.
  describe('rewriteI18nFieldReferences', () => {
    const EN_ID = '7c4754e7-3363-48ca-af99-632522226b51';
    const ES_ID = '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a';

    test('root field becomes a companion node with the resolved langId', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        { queryStatement: { where: { name: { iLike: '%Germ%' } } } },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: { countryI18n: { name: { iLike: '%Germ%' }, langId: { eq: EN_ID } } },
      });
    });

    test('two translated fields in the same node collapse into ONE companion node', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            where: { name: { iLike: '%Germ%' }, slug: { eq: 'de' } },
          },
        },
        'countryI18n',
        ['name', 'slug'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: {
          countryI18n: {
            name: { iLike: '%Germ%' },
            slug: { eq: 'de' },
            langId: { eq: EN_ID },
          },
        },
      });
    });

    test('rewrites a translated field nested inside and / or / not', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            where: {
              and: [
                { or: [{ name: { iLike: '%Germ%' } }, { iso3166Alpha2: { eq: 'ZZ' } }] },
                { not: { name: { eq: 'excluded' } } },
              ],
            },
          },
        },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: {
          and: [
            {
              or: [
                { countryI18n: { name: { iLike: '%Germ%' }, langId: { eq: EN_ID } } },
                { iso3166Alpha2: { eq: 'ZZ' } },
              ],
            },
            { not: { countryI18n: { name: { eq: 'excluded' }, langId: { eq: EN_ID } } } },
          ],
        },
      });
    });

    test('a where subtree under another relation key is left untouched', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            where: { legalEntity: { name: { iLike: '%acme%' } } },
          },
        },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: { legalEntity: { name: { iLike: '%acme%' } } },
      });
    });

    test('an existing client companion filter is combined under and, never overwritten', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            where: {
              countryI18n: { slug: { eq: 'manual' } },
              name: { iLike: '%Germ%' },
            },
          },
        },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: {
          and: [
            { countryI18n: { slug: { eq: 'manual' } } },
            { countryI18n: { name: { iLike: '%Germ%' }, langId: { eq: EN_ID } } },
          ],
        },
      });
    });

    test('through path country.countryI18n rewrites only the country subtree', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            where: {
              country: { name: { iLike: '%Germ%' } },
              iso3166Alpha2: { eq: 'ZZ' },
            },
          },
        },
        'country.countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: {
          country: { countryI18n: { name: { iLike: '%Germ%' }, langId: { eq: EN_ID } } },
          iso3166Alpha2: { eq: 'ZZ' },
        },
      });
    });

    test('* rewrites the field but adds no langId', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        { queryStatement: { where: { name: { iLike: '%Germ%' } } } },
        'countryI18n',
        ['name'],
        '*',
      );

      expect(queryStatement).toEqual({
        where: { countryI18n: { name: { iLike: '%Germ%' } } },
      });
    });

    test('an unknown Content-Language header falls back to the APP_FALLBACK_LANG id', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        { queryStatement: { where: { name: { iLike: '%Germ%' } } } },
        'countryI18n',
        ['name'],
        'xx',
      );

      expect(queryStatement).toEqual({
        where: { countryI18n: { name: { iLike: '%Germ%' }, langId: { eq: ES_ID } } },
      });
    });

    test('order: root field name becomes countryI18n.name, other clauses untouched', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            order: [
              { field: 'name', dir: 'asc' },
              { field: 'rowId', dir: 'desc' },
            ],
          },
        },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      });
    });

    test('order: dotted country.name becomes country.countryI18n.name when the relation is requested', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: {
            relations: { country: true },
            order: [{ field: 'country.name', dir: 'asc' }],
          },
        },
        'country.countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        relations: { country: true },
        order: [{ field: 'country.countryI18n.name', dir: 'asc' }],
      });
    });

    // Design D6/D7: the rejection for these two shapes names the field the CLIENT sent, never the
    // rewritten internal companion path — the client cannot act on an internal name it never wrote.
    test('order: Content-Language "*" on a translated field throws naming the CLIENT field, not the companion label', async () => {
      await expect(
        service.rewriteI18nFieldReferences(
          { queryStatement: { order: [{ field: 'name', dir: 'asc' }] } },
          'countryI18n',
          ['name'],
          '*',
        ),
      ).rejects.toThrow(/"name"/);

      await expect(
        service.rewriteI18nFieldReferences(
          { queryStatement: { order: [{ field: 'name', dir: 'asc' }] } },
          'countryI18n',
          ['name'],
          '*',
        ),
      ).rejects.not.toThrow(/countryI18n/);
    });

    test('order: sorting through a relation that was not requested throws naming the CLIENT field and the relation', async () => {
      await expect(
        service.rewriteI18nFieldReferences(
          { queryStatement: { order: [{ field: 'country.name', dir: 'asc' }] } },
          'country.countryI18n',
          ['name'],
          'en',
        ),
      ).rejects.toThrow(/"country\.name"/);

      await expect(
        service.rewriteI18nFieldReferences(
          { queryStatement: { order: [{ field: 'country.name', dir: 'asc' }] } },
          'country.countryI18n',
          ['name'],
          'en',
        ),
      ).rejects.toThrow(/"country" relation/);
    });

    test('order: the relation requested on the CONSTRAINT (not the query statement) also satisfies D7', async () => {
      const { queryStatement } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: { order: [{ field: 'country.name', dir: 'asc' }] },
          constraint: { relations: { country: true } },
        },
        'country.countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        order: [{ field: 'country.countryI18n.name', dir: 'asc' }],
      });
    });

    test('the same rewrite runs on the constraint, independently of the query statement', async () => {
      const { queryStatement, constraint } = await service.rewriteI18nFieldReferences(
        {
          queryStatement: { where: { name: { iLike: '%Germ%' } } },
          constraint: {
            where: { name: { eq: 'Deutschland' } },
            order: [{ field: 'name', dir: 'desc' }],
          },
        },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual({
        where: { countryI18n: { name: { iLike: '%Germ%' }, langId: { eq: EN_ID } } },
      });
      expect(constraint).toEqual({
        where: { countryI18n: { name: { eq: 'Deutschland' }, langId: { eq: EN_ID } } },
        order: [{ field: 'countryI18n.name', dir: 'desc' }],
      });
    });

    test('does not mutate its inputs', async () => {
      const queryStatement: QueryStatement = {
        where: { name: { iLike: '%Germ%' } },
        order: [{ field: 'name', dir: 'asc' }],
      };
      const original = JSON.parse(JSON.stringify(queryStatement));

      await service.rewriteI18nFieldReferences({ queryStatement }, 'countryI18n', ['name'], 'en');

      expect(queryStatement).toEqual(original);
    });

    test('no translated field referenced — statements are deep-equal to the input', async () => {
      const input: QueryStatement = {
        where: { iso3166Alpha2: { eq: 'ZZ' } },
        order: [{ field: 'rowId', dir: 'desc' }],
      };

      const { queryStatement } = await service.rewriteI18nFieldReferences(
        { queryStatement: input },
        'countryI18n',
        ['name'],
        'en',
      );

      expect(queryStatement).toEqual(input);
    });

    test('add() regression: the shared language resolution keeps add() output identical, root and dotted paths', async () => {
      expect(await service.add({}, 'countryI18n', 'en')).toEqual({
        relations: {
          countryI18n: { where: { langId: { eq: EN_ID } } },
        },
      });
      expect(await service.add({}, 'country.countryI18n', 'en')).toEqual({
        relations: {
          country: {
            relations: {
              countryI18n: { where: { langId: { eq: EN_ID } } },
            },
          },
        },
      });
    });

    // Runs BEFORE `QueryDslValidator`: a shape it does not recognise is left untouched (returned
    // as-is), the same contract `masked-property-query.guard.ts` documents, so the validator
    // produces its own `QueryDslError` for it later instead of an anonymous `TypeError`.
    describe('malformed input is left untouched, never crashed', () => {
      test('and/or not an array is left as-is', async () => {
        const input = { where: { and: 'not-an-array', name: { iLike: '%x%' } } } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect((queryStatement!.where as Record<string, unknown>).and).toBe('not-an-array');
      });

      test('not not an object is left as-is', async () => {
        const input = { where: { not: 'not-an-object' } } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({ where: { not: 'not-an-object' } });
      });

      test('order not an array is left as-is', async () => {
        const input = { order: 'not-an-array' } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({ order: 'not-an-array' });
      });

      test('an order clause that is null is left as-is', async () => {
        const input = { order: [null, { field: 'rowId', dir: 'desc' }] } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({
          order: [null, { field: 'rowId', dir: 'desc' }],
        });
      });

      test('an order clause with a non-string field is left as-is', async () => {
        const input = { order: [{ field: 123, dir: 'asc' }] } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({ order: [{ field: 123, dir: 'asc' }] });
      });

      test('a non-object value under a relation key being rewritten is left as-is, never corrupted into an indexed object', async () => {
        const input = { where: { country: 'x' } } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'country.countryI18n',
          ['name'],
          'en',
        );

        // A non-object value under a relation key must round-trip unchanged: walking it with
        // `Object.entries` would silently turn a string into an indexed object.
        expect(queryStatement).toEqual({ where: { country: 'x' } });
      });

      test('a root where that is an array is left as-is, never rebuilt into a plain object', async () => {
        const input = { where: [{ name: { iLike: '%x%' } }] } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({ where: [{ name: { iLike: '%x%' } }] });
      });

      test('a `not` value that is an array is left as-is', async () => {
        const input = { where: { not: [{ name: { iLike: '%x%' } }] } } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({ where: { not: [{ name: { iLike: '%x%' } }] } });
      });

      test('an array under a relation key on the through-relation path is left as-is', async () => {
        const input = { where: { country: [{ name: { iLike: '%x%' } }] } } as never;

        const { queryStatement } = await service.rewriteI18nFieldReferences(
          { queryStatement: input },
          'country.countryI18n',
          ['name'],
          'en',
        );

        expect(queryStatement).toEqual({ where: { country: [{ name: { iLike: '%x%' } }] } });
      });
    });
  });
});

// `rewriteI18nFieldReferences` resolves the request language lazily — only once a translated field
// reference is actually found — so a statement that never references one never reads the langs
// cache. A dedicated module wires a `CACHE_MANAGER` that THROWS, so any eager read surfaces as a
// rejected promise.
describe('CoreAddI18nConstraintService — lazy language resolution', () => {
  let throwingCacheService: CoreAddI18nConstraintService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [CacheModule.register()],
      providers: [
        CoreAddI18nConstraintService,
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: () => {
              throw new Error('the langs cache must not be read for this statement');
            },
          },
        },
        {
          provide: ConfigService,
          useValue: { get: () => '' },
        },
      ],
    }).compile();

    throwingCacheService = module.get<CoreAddI18nConstraintService>(CoreAddI18nConstraintService);
  });

  test('a statement referencing no translated field never resolves the language', async () => {
    const input: QueryStatement = {
      where: { iso3166Alpha2: { eq: 'ZZ' } },
      order: [{ field: 'rowId', dir: 'desc' }],
    };

    await expect(
      throwingCacheService.rewriteI18nFieldReferences(
        { queryStatement: input },
        'countryI18n',
        ['name'],
        'en',
      ),
    ).resolves.toEqual({ queryStatement: input });
  });

  test('a statement that DOES reference a translated field still resolves the language (surfacing the cache failure)', async () => {
    await expect(
      throwingCacheService.rewriteI18nFieldReferences(
        { queryStatement: { where: { name: { iLike: '%x%' } } } },
        'countryI18n',
        ['name'],
        'en',
      ),
    ).rejects.toThrow('the langs cache must not be read for this statement');
  });
});

// Sibling `and`/`or` children are rewritten concurrently via `Promise.all` — the request language
// must still resolve AT MOST once per `rewriteI18nFieldReferences` call, not once per child that
// references a translated field.
describe('CoreAddI18nConstraintService — language resolution is memoised across concurrent siblings', () => {
  let countingCacheService: CoreAddI18nConstraintService;
  let getCallCount: number;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [CacheModule.register()],
      providers: [
        CoreAddI18nConstraintService,
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: (key: string) => {
              if (key === 'common/langs') getCallCount++;
              return key === 'common/langs' ? langs : null;
            },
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

    countingCacheService = module.get<CoreAddI18nConstraintService>(CoreAddI18nConstraintService);
  });

  beforeEach(() => {
    getCallCount = 0;
  });

  test('and siblings that both reference a translated field resolve the language exactly once', async () => {
    const { queryStatement } = await countingCacheService.rewriteI18nFieldReferences(
      {
        queryStatement: {
          where: { and: [{ name: { iLike: '%x%' } }, { slug: { eq: 'y' } }] },
        },
      },
      'countryI18n',
      ['name', 'slug'],
      'en',
    );

    expect(queryStatement).toEqual({
      where: {
        and: [
          {
            countryI18n: {
              name: { iLike: '%x%' },
              langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' },
            },
          },
          {
            countryI18n: {
              slug: { eq: 'y' },
              langId: { eq: '7c4754e7-3363-48ca-af99-632522226b51' },
            },
          },
        ],
      },
    });
    expect(getCallCount).toBe(1);
  });
});
