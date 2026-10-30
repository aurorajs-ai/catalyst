import { CommonCreateAdministrativeAreasLevel1Handler } from '@app/common/administrative-area-level-1/index.js';
import { administrativeAreasLevel1, countries } from '@app/common/common.seed.js';
import { CommonCreateCountriesHandler } from '@app/common/country/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';

import { CommonGetAdministrativeAreasLevel1Handler } from '@app/common/administrative-area-level-1/index.js';
import { CommonGetCountriesHandler } from '@app/common/country/index.js';
import { CommonGeographySeeder } from './common-geography.seeder.js';

function createHandlers() {
  return {
    getCountriesHandler: { main: vi.fn() },
    createCountriesHandler: { main: vi.fn().mockResolvedValue(true) },
    getAdministrativeAreasLevel1Handler: { main: vi.fn() },
    createAdministrativeAreasLevel1Handler: { main: vi.fn().mockResolvedValue(true) },
  };
}

/** A fake `DRIZZLE_CONNECTION`: `transaction()` invokes the callback with a distinguishable
 * marker object standing in for the real Drizzle `tx` handle, so tests can assert the SAME
 * marker travels into every handler call's `handlerMeta.repositoryOptions.transaction`. */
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
): Promise<CommonGeographySeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      CommonGeographySeeder,
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: CommonGetCountriesHandler, useValue: handlers.getCountriesHandler },
      { provide: CommonCreateCountriesHandler, useValue: handlers.createCountriesHandler },
      {
        provide: CommonGetAdministrativeAreasLevel1Handler,
        useValue: handlers.getAdministrativeAreasLevel1Handler,
      },
      {
        provide: CommonCreateAdministrativeAreasLevel1Handler,
        useValue: handlers.createAdministrativeAreasLevel1Handler,
      },
    ],
  }).compile();

  return moduleRef.get(CommonGeographySeeder);
}

// Spain has a distinct translated name in each of the 5 languages in common.seed.ts — literal
// fixture data, used below to pin which language a batch call actually carries, by content, not
// by re-deriving the seeder's own grouping.
const ES_ID = '1524b7ca-163c-4402-a80c-2853e37dd1bf';
const ES_NAME_BY_CONTENT_LANGUAGE: Record<string, string> = {
  es: 'España', // langId 4470b5ab-9d57-4c9d-a68f-5bf8e32f543a
  en: 'Spain', // langId 7c4754e7-3363-48ca-af99-632522226b51
  fr: 'Espagne', // langId 47ecef11-3d7d-426b-967d-31f2f737b65c
  de: 'Spanien', // langId 94c893c1-3eb7-4f22-a878-b405c6d42e09
  pt: 'Espanha', // langId dbf8a12d-70af-4a83-adb7-209daf56ab64
};

describe('CommonGeographySeeder', () => {
  it('pins the literal totals of the geography seed data (248 countries x 5 languages, 3332 level-1 regions)', () => {
    const distinctCountryIds = new Set(countries.map((country) => country.id));
    const distinctLangIds = new Set(countries.map((country) => country.langId));

    expect(distinctCountryIds.size).toBe(248);
    expect(distinctLangIds.size).toBe(5);
    expect(countries.length).toBe(1240);
    expect(administrativeAreasLevel1.length).toBe(3332);
  });

  it('seeds every country translation and every level-1 region on two empty tables, each inside its own transaction', async () => {
    const handlers = createHandlers();
    handlers.getCountriesHandler.main.mockResolvedValue([]);
    handlers.getAdministrativeAreasLevel1Handler.main.mockResolvedValue([]);
    const { db, tx } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(handlers.getCountriesHandler.main).toHaveBeenCalledWith({ limit: 1 });
    expect(handlers.getAdministrativeAreasLevel1Handler.main).toHaveBeenCalledWith({ limit: 1 });
    expect(db.transaction).toHaveBeenCalledTimes(2);

    // Exactly 5 batch calls — one per language — never the whole payload in a single call.
    expect(handlers.createCountriesHandler.main).toHaveBeenCalledTimes(5);

    const contentLanguagesSeen: string[] = [];
    for (const [rows, handlerMeta] of handlers.createCountriesHandler.main.mock.calls as [
      Array<Record<string, unknown>>,
      { meta: { contentLanguage: string }; repositoryOptions: { transaction: unknown } },
    ][]) {
      expect(rows).toHaveLength(248);
      expect(handlerMeta.repositoryOptions.transaction).toBe(tx);

      const contentLanguage = handlerMeta.meta.contentLanguage;
      expect(ES_NAME_BY_CONTENT_LANGUAGE).toHaveProperty(contentLanguage);
      contentLanguagesSeen.push(contentLanguage);

      // proves the grouping and the per-call language are both correct — not just their counts —
      // by the literal translated name a real (langId, country) pair carries.
      const esRow = rows.find((row) => row.id === ES_ID);
      expect(esRow?.name).toBe(ES_NAME_BY_CONTENT_LANGUAGE[contentLanguage]);
      expect(esRow).not.toHaveProperty('langId');
      expect(esRow).not.toHaveProperty('availableLangs');
    }
    expect(new Set(contentLanguagesSeen)).toEqual(new Set(['es', 'en', 'fr', 'de', 'pt']));

    // Level-1 regions: exactly 1 batch call, all 3332 rows, no i18n split.
    expect(handlers.createAdministrativeAreasLevel1Handler.main).toHaveBeenCalledTimes(1);
    const [regionRows, regionMeta] = handlers.createAdministrativeAreasLevel1Handler.main.mock
      .calls[0] as [unknown[], { repositoryOptions: { transaction: unknown } }];
    expect(regionRows).toHaveLength(3332);
    expect(regionMeta.repositoryOptions.transaction).toBe(tx);
  });

  it('creates nothing for countries when common_country already has a row, but still seeds the empty level-1 table', async () => {
    const handlers = createHandlers();
    handlers.getCountriesHandler.main.mockResolvedValue([{ id: 'existing-country' }]);
    handlers.getAdministrativeAreasLevel1Handler.main.mockResolvedValue([]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(handlers.createCountriesHandler.main).not.toHaveBeenCalled();
    expect(handlers.createAdministrativeAreasLevel1Handler.main).toHaveBeenCalledTimes(1);
    expect(db.transaction).toHaveBeenCalledTimes(1); // only the regions gate opened one
  });

  it('creates nothing for level-1 regions when the table already has a row, but still seeds the empty countries table', async () => {
    const handlers = createHandlers();
    handlers.getCountriesHandler.main.mockResolvedValue([]);
    handlers.getAdministrativeAreasLevel1Handler.main.mockResolvedValue([{ id: 'existing-area' }]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(handlers.createAdministrativeAreasLevel1Handler.main).not.toHaveBeenCalled();
    expect(handlers.createCountriesHandler.main).toHaveBeenCalledTimes(5);
    expect(db.transaction).toHaveBeenCalledTimes(1); // only the countries gate opened one
  });

  it('creates nothing and opens no transaction at all when both tables already have data', async () => {
    const handlers = createHandlers();
    handlers.getCountriesHandler.main.mockResolvedValue([{ id: 'existing-country' }]);
    handlers.getAdministrativeAreasLevel1Handler.main.mockResolvedValue([{ id: 'existing-area' }]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.createCountriesHandler.main).not.toHaveBeenCalled();
    expect(handlers.createAdministrativeAreasLevel1Handler.main).not.toHaveBeenCalled();
  });

  it('lets a mid-transaction countries write failure escape onApplicationBootstrap(), so Drizzle rolls back — not swallowed', async () => {
    const handlers = createHandlers();
    handlers.getCountriesHandler.main.mockResolvedValue([]);
    handlers.getAdministrativeAreasLevel1Handler.main.mockResolvedValue([]);
    handlers.createCountriesHandler.main.mockRejectedValueOnce(
      new Error('unique constraint violation'),
    );
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow('unique constraint violation');
    // The countries transaction failed before the regions gate ran.
    expect(handlers.createAdministrativeAreasLevel1Handler.main).not.toHaveBeenCalled();
  });

  it('lets a mid-transaction level-1 write failure escape onApplicationBootstrap(), so Drizzle rolls back — not swallowed', async () => {
    const handlers = createHandlers();
    handlers.getCountriesHandler.main.mockResolvedValue([]);
    handlers.getAdministrativeAreasLevel1Handler.main.mockResolvedValue([]);
    handlers.createAdministrativeAreasLevel1Handler.main.mockRejectedValueOnce(
      new Error('unique constraint violation'),
    );
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow('unique constraint violation');
    // The countries transaction (which ran first) completed fully before the failure.
    expect(handlers.createCountriesHandler.main).toHaveBeenCalledTimes(5);
  });
});
