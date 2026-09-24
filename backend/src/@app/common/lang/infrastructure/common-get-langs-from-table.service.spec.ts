import { CommonLang, CommonLangDirEnum, CoreLangDir } from '@api/graphql.js';
import { CommonDrizzleLangRepository } from '@app/common/lang/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import { CommonGetLangsFromTableService } from './common-get-langs-from-table.service.js';

// SYNTHESIZED — anchored on the JSON adapter (core-get-langs-from-json.service.ts)
// and the catalyst-backend-testing conventions. No @ApplySchema/@Format/@Sanitize
// / @EmitEvent decorator on this class (it is a plain port implementation), so the
// decorator-fires-in-TestingModule gotcha does not apply here.
describe('CommonGetLangsFromTableService', () => {
  let service: CommonGetLangsFromTableService;
  const repository = { get: vi.fn() };

  // In-memory fake standing in for cache-manager's Cache — realistic get/set
  // roundtrip instead of brittle call-order mocking.
  const store = new Map<string, unknown>();
  const cacheManager = {
    get: vi.fn(async (key: string) => store.get(key)),
    set: vi.fn(async (key: string, value: unknown) => {
      store.set(key, value);
    }),
  };

  const row: CommonLang = {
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
        CommonGetLangsFromTableService,
        { provide: CACHE_MANAGER, useValue: cacheManager },
        { provide: CommonDrizzleLangRepository, useValue: repository },
      ],
    }).compile();

    service = moduleRef.get(CommonGetLangsFromTableService);
  });

  it('returns CommonLang rows mapped to the CoreLang shape', async () => {
    repository.get.mockResolvedValue([row]);

    const result = await service.get();

    expect(repository.get).toHaveBeenCalled();
    expect(result).toEqual([
      {
        id: row.id,
        name: row.name,
        image: row.image,
        iso6392: row.iso6392,
        iso6393: row.iso6393,
        ietf: row.ietf,
        externalId: row.externalId,
        dir: CoreLangDir.LTR,
        sort: row.sort,
        isActive: row.isActive,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        deletedAt: row.deletedAt,
      },
    ]);
  });

  it('caches the mapped catalog under the common/langs key, same as the JSON adapter', async () => {
    repository.get.mockResolvedValue([row]);

    await service.get();

    expect(cacheManager.set).toHaveBeenCalledWith(
      'common/langs',
      expect.arrayContaining([expect.objectContaining({ id: row.id, dir: CoreLangDir.LTR })]),
    );

    // second call must be served from cache — no second repository round-trip
    await service.get();
    expect(repository.get).toHaveBeenCalledTimes(1);
  });

  it('throws an actionable error when the CommonLang table is empty, without falling back to JSON', async () => {
    repository.get.mockResolvedValue([]);

    await expect(service.get()).rejects.toThrow(/CommonLang table is empty/i);
    expect(cacheManager.set).not.toHaveBeenCalled();
  });
});
