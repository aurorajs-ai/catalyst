import { CommonLang, CommonLangDirEnum, CoreLangDir } from '@api/graphql.js';
import { CommonDrizzleLangRepository } from '@app/common/lang/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { CommonGetFallbackLangFromTableService } from './common-get-fallback-lang-from-table.service.js';

// SYNTHESIZED — anchored on the JSON adapter (core-get-fallback-lang-from-json.service.ts)
// and catalyst-backend-testing conventions. Plain port implementation, no
// @ApplySchema/@Format/@Sanitize/@EmitEvent — the decorator-fires-in-TestingModule
// gotcha does not apply.
describe('CommonGetFallbackLangFromTableService', () => {
  let service: CommonGetFallbackLangFromTableService;
  const repository = { get: vi.fn() };
  const configService = { get: vi.fn() };

  const store = new Map<string, unknown>();
  const cacheManager = {
    get: vi.fn(async (key: string) => store.get(key)),
    set: vi.fn(async (key: string, value: unknown) => {
      store.set(key, value);
    }),
  };

  const esRow: CommonLang = {
    id: 'a3e2f2a0-0000-4000-8000-000000000001',
    rowId: 1,
    name: 'Español',
    image: null,
    iso6392: 'es',
    iso6393: 'spa',
    ietf: 'es',
    externalId: null,
    dir: CommonLangDirEnum.LTR,
    sort: 1,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: null,
    deletedAt: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    store.clear();

    const moduleRef = await Test.createTestingModule({
      providers: [
        CommonGetFallbackLangFromTableService,
        { provide: CACHE_MANAGER, useValue: cacheManager },
        { provide: ConfigService, useValue: configService },
        { provide: CommonDrizzleLangRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(CommonGetFallbackLangFromTableService);
  });

  it('resolves APP_FALLBACK_LANG against the table by iso6392', async () => {
    configService.get.mockReturnValue('es');
    repository.get.mockResolvedValue([esRow]);

    const result = await service.get();

    expect(configService.get).toHaveBeenCalledWith('APP_FALLBACK_LANG');
    expect(repository.get).toHaveBeenCalledWith(
      expect.objectContaining({
        queryStatement: { where: { iso6392: { eq: 'es' } } },
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({ id: esRow.id, iso6392: 'es', dir: CoreLangDir.LTR }),
    );
  });

  it('caches the resolved fallback lang under the common/fallback-lang key, same as the JSON adapter', async () => {
    configService.get.mockReturnValue('es');
    repository.get.mockResolvedValue([esRow]);

    await service.get();

    expect(cacheManager.set).toHaveBeenCalledWith(
      'common/fallback-lang',
      expect.objectContaining({ iso6392: 'es' }),
    );
  });
});
