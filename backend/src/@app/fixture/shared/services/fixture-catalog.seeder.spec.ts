import {
  FixtureCreateLargeCatalogItemsHandler,
  FixtureGetLargeCatalogItemsHandler,
} from '@app/fixture/large-catalog-item/index.js';
import {
  FixtureCreateSmallCatalogItemsHandler,
  FixtureGetSmallCatalogItemsHandler,
} from '@app/fixture/small-catalog-item/index.js';
import { DRIZZLE_CONNECTION, type QueryStatement } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';

import {
  FIXTURE_LARGE_CATALOG_ITEM_COUNT,
  FIXTURE_SMALL_CATALOG_ITEM_COUNT,
  FixtureCatalogSeeder,
} from './fixture-catalog.seeder.js';

function createHandlers() {
  return {
    getSmall: { main: vi.fn().mockResolvedValue([]) },
    createSmall: { main: vi.fn().mockResolvedValue(true) },
    getLarge: { main: vi.fn().mockResolvedValue([]) },
    createLarge: { main: vi.fn().mockResolvedValue(true) },
  };
}

/** A fake `DRIZZLE_CONNECTION`: `transaction()` hands the callback a marker standing in for the
 * real Drizzle `tx`, so tests can assert the SAME marker reaches every write. */
function createDbConnection() {
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<void>) => callback(tx)),
  };
  return { db, tx };
}

async function buildSeeder(
  handlers: ReturnType<typeof createHandlers>,
  db: ReturnType<typeof createDbConnection>['db'],
): Promise<FixtureCatalogSeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      FixtureCatalogSeeder,
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: FixtureGetSmallCatalogItemsHandler, useValue: handlers.getSmall },
      { provide: FixtureCreateSmallCatalogItemsHandler, useValue: handlers.createSmall },
      { provide: FixtureGetLargeCatalogItemsHandler, useValue: handlers.getLarge },
      { provide: FixtureCreateLargeCatalogItemsHandler, useValue: handlers.createLarge },
    ],
  }).compile();

  return moduleRef.get(FixtureCatalogSeeder);
}

describe('FixtureCatalogSeeder', () => {
  it('seeds both catalogs inside ONE transaction when both tables are empty', async () => {
    const handlers = createHandlers();
    const { db, tx } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(handlers.getSmall.main).toHaveBeenCalledWith({ limit: 1 } satisfies QueryStatement);
    expect(handlers.getLarge.main).toHaveBeenCalledWith({ limit: 1 } satisfies QueryStatement);
    expect(db.transaction).toHaveBeenCalledTimes(1);

    const [smallRows, smallMeta] = handlers.createSmall.main.mock.calls[0];
    const [largeRows, largeMeta] = handlers.createLarge.main.mock.calls[0];
    expect(smallRows).toHaveLength(FIXTURE_SMALL_CATALOG_ITEM_COUNT);
    expect(largeRows).toHaveLength(FIXTURE_LARGE_CATALOG_ITEM_COUNT);
    expect(smallMeta.repositoryOptions.transaction).toBe(tx);
    expect(largeMeta.repositoryOptions.transaction).toBe(tx);
  });

  it('generates unique deterministic ids and codes, never colliding across the two catalogs', async () => {
    const handlers = createHandlers();
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    const smallRows = handlers.createSmall.main.mock.calls[0][0] as { id: string; code: string }[];
    const largeRows = handlers.createLarge.main.mock.calls[0][0] as { id: string; code: string }[];
    const ids = [...smallRows, ...largeRows].map((row) => row.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(smallRows.map((row) => row.code)).size).toBe(smallRows.length);
    expect(new Set(largeRows.map((row) => row.code)).size).toBe(largeRows.length);

    // Same output on a second boot of a fresh database: ids are index-derived, not random.
    const secondHandlers = createHandlers();
    const secondSeeder = await buildSeeder(secondHandlers, createDbConnection().db);
    await secondSeeder.onApplicationBootstrap();
    expect(secondHandlers.createLarge.main.mock.calls[0][0]).toEqual(largeRows);
  });

  it('seeds only the small catalog when the large table already has rows', async () => {
    const handlers = createHandlers();
    handlers.getLarge.main.mockResolvedValue([{ id: 'existing' }]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(handlers.createSmall.main).toHaveBeenCalledTimes(1);
    expect(handlers.createLarge.main).not.toHaveBeenCalled();
  });

  it('seeds only the large catalog when the small table already has rows', async () => {
    const handlers = createHandlers();
    handlers.getSmall.main.mockResolvedValue([{ id: 'existing' }]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(handlers.createSmall.main).not.toHaveBeenCalled();
    expect(handlers.createLarge.main).toHaveBeenCalledTimes(1);
  });

  it('writes nothing and never opens a transaction when both tables already have rows', async () => {
    const handlers = createHandlers();
    handlers.getSmall.main.mockResolvedValue([{ id: 'existing' }]);
    handlers.getLarge.main.mockResolvedValue([{ id: 'existing' }]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.createSmall.main).not.toHaveBeenCalled();
    expect(handlers.createLarge.main).not.toHaveBeenCalled();
  });
});
