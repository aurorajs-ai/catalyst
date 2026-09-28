import { FiscalCreatePositionHandler } from '@app/fiscal/position/index.js';
import {
  FiscalCreateTaxGroupHandler,
  FiscalGetTaxGroupsHandler,
} from '@app/fiscal/tax-group/index.js';
import { FiscalCreateTaxPositionHandler } from '@app/fiscal/tax-position/index.js';
import { FiscalCreateTaxHandler } from '@app/fiscal/tax/index.js';
import { DRIZZLE_CONNECTION, type QueryStatement } from '@aurorajs.dev/core-back';
import type {
  FiscalAdministrativeAreaLevel1Lookup,
  FiscalCountryLookup,
  IFiscalGeographyReader,
} from '@bridges/fiscal/geography/index.js';
import { FISCAL_GEOGRAPHY_READER } from '@bridges/fiscal/geography/index.js';
import { Test } from '@nestjs/testing';

import { FISCAL_CATALOG_POSITIONS, FISCAL_CATALOG_TAX_GROUPS } from './fiscal-catalog-seed.data.js';
import { FiscalCatalogSeeder } from './fiscal-catalog.seeder.js';

/** Country/region ids a real `common` catalog would have — keyed by the ISO code the seeder
 * resolves through the FISCAL_GEOGRAPHY_READER port. */
const COUNTRY_IDS: Record<string, string> = {
  ES: 'country-es',
  PT: 'country-pt',
  IT: 'country-it',
};
const AREA_IDS: Record<string, { id: string }> = {
  'ES-CN': { id: 'area-es-cn' },
  'PT-MA': { id: 'area-pt-ma' },
  'PT-AC': { id: 'area-pt-ac' },
};

function createHandlers() {
  return {
    getTaxGroupsHandler: { main: vi.fn() },
    createTaxGroupHandler: { main: vi.fn().mockResolvedValue({}) },
    createPositionHandler: { main: vi.fn().mockResolvedValue({}) },
    createTaxHandler: { main: vi.fn().mockResolvedValue({}) },
    createTaxPositionHandler: { main: vi.fn().mockResolvedValue({}) },
  };
}

function createFoundGeographyReader(): IFiscalGeographyReader {
  return {
    findCountryByIso3166Alpha2: vi.fn(
      async (iso3166Alpha2: string): Promise<FiscalCountryLookup | null> => {
        const id = COUNTRY_IDS[iso3166Alpha2];
        return id ? { id } : null;
      },
    ),
    findAdministrativeAreaLevel1ByCode: vi.fn(
      async (code: string): Promise<FiscalAdministrativeAreaLevel1Lookup | null> => {
        return AREA_IDS[code] ?? null;
      },
    ),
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
  geographyReader: IFiscalGeographyReader,
  db: ReturnType<typeof createDbConnection>['db'],
): Promise<FiscalCatalogSeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      FiscalCatalogSeeder,
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: FiscalGetTaxGroupsHandler, useValue: handlers.getTaxGroupsHandler },
      { provide: FiscalCreateTaxGroupHandler, useValue: handlers.createTaxGroupHandler },
      { provide: FiscalCreatePositionHandler, useValue: handlers.createPositionHandler },
      { provide: FiscalCreateTaxHandler, useValue: handlers.createTaxHandler },
      { provide: FiscalCreateTaxPositionHandler, useValue: handlers.createTaxPositionHandler },
      { provide: FISCAL_GEOGRAPHY_READER, useValue: geographyReader },
    ],
  }).compile();

  return moduleRef.get(FiscalCatalogSeeder);
}

describe('FiscalCatalogSeeder', () => {
  it('pins the literal totals of the default catalog (5 groups, 9 positions, 84 taxes, 279 pivot rows)', async () => {
    const { FISCAL_CATALOG_TAXES } = await import('./fiscal-catalog-seed.data.js');

    expect(FISCAL_CATALOG_TAX_GROUPS.length).toBe(5);
    expect(FISCAL_CATALOG_POSITIONS.length).toBe(9);
    expect(FISCAL_CATALOG_TAXES.length).toBe(84);

    const totalPivotRows = FISCAL_CATALOG_TAXES.reduce(
      (sum, tax) => sum + tax.positionCodes.length,
      0,
    );
    expect(totalPivotRows).toBe(279);
  });

  it('seeds every group, position, tax and pivot row on an empty catalog, inside one transaction', async () => {
    const handlers = createHandlers();
    handlers.getTaxGroupsHandler.main.mockResolvedValue([]); // empty catalog
    const geographyReader = createFoundGeographyReader();
    const { db, tx } = createDbConnection();

    const seeder = await buildSeeder(handlers, geographyReader, db);
    await seeder.onApplicationBootstrap();

    expect(handlers.getTaxGroupsHandler.main).toHaveBeenCalledWith({
      limit: 1,
    } satisfies QueryStatement);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(handlers.createTaxGroupHandler.main).toHaveBeenCalledTimes(5);
    expect(handlers.createPositionHandler.main).toHaveBeenCalledTimes(9);
    expect(handlers.createTaxHandler.main).toHaveBeenCalledTimes(84);
    expect(handlers.createTaxPositionHandler.main).toHaveBeenCalledTimes(279);

    // Every write joins the SAME transaction handle.
    for (const call of handlers.createTaxGroupHandler.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }
    for (const call of handlers.createPositionHandler.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }
    for (const call of handlers.createTaxHandler.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }
    for (const call of handlers.createTaxPositionHandler.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }
  });

  it('creates nothing and never opens a transaction when at least one tax group already exists', async () => {
    const handlers = createHandlers();
    handlers.getTaxGroupsHandler.main.mockResolvedValue([{ id: 'existing-tax-group' }]);
    const geographyReader = createFoundGeographyReader();
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, geographyReader, db);
    await seeder.onApplicationBootstrap();

    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.createTaxGroupHandler.main).not.toHaveBeenCalled();
    expect(handlers.createPositionHandler.main).not.toHaveBeenCalled();
    expect(handlers.createTaxHandler.main).not.toHaveBeenCalled();
    expect(handlers.createTaxPositionHandler.main).not.toHaveBeenCalled();
    // The empty-catalog check is decisive on its own — geography is never even resolved.
    expect(geographyReader.findCountryByIso3166Alpha2).not.toHaveBeenCalled();
  });

  it('fails boot naming the missing country, with the transaction never opened and nothing written', async () => {
    const handlers = createHandlers();
    handlers.getTaxGroupsHandler.main.mockResolvedValue([]);
    const geographyReader: IFiscalGeographyReader = {
      findCountryByIso3166Alpha2: vi.fn(async () => null),
      findAdministrativeAreaLevel1ByCode: vi.fn(async () => ({ id: 'x' })),
    };
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, geographyReader, db);

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow(/ES/);
    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.createTaxGroupHandler.main).not.toHaveBeenCalled();
    expect(handlers.createTaxHandler.main).not.toHaveBeenCalled();
  });

  it('fails boot naming the missing region, with the transaction never opened and nothing written', async () => {
    const handlers = createHandlers();
    handlers.getTaxGroupsHandler.main.mockResolvedValue([]);
    const geographyReader: IFiscalGeographyReader = {
      findCountryByIso3166Alpha2: vi.fn(async (iso: string) =>
        COUNTRY_IDS[iso] ? { id: COUNTRY_IDS[iso] } : null,
      ),
      findAdministrativeAreaLevel1ByCode: vi.fn(async () => null),
    };
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, geographyReader, db);

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow(/ES-CN/);
    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.createTaxGroupHandler.main).not.toHaveBeenCalled();
    expect(handlers.createTaxHandler.main).not.toHaveBeenCalled();
  });

  it('lets a mid-transaction write failure escape onApplicationBootstrap(), so Drizzle rolls back — not swallowed', async () => {
    const handlers = createHandlers();
    handlers.getTaxGroupsHandler.main.mockResolvedValue([]);
    handlers.createTaxHandler.main.mockRejectedValueOnce(new Error('unique constraint violation'));
    const geographyReader = createFoundGeographyReader();
    const { db, tx } = createDbConnection();

    const seeder = await buildSeeder(handlers, geographyReader, db);

    // The fake `db.transaction` (like the real Drizzle one) rejects when its callback rejects —
    // `onApplicationBootstrap()` must propagate that rejection, not catch and log it. A
    // try/catch added later around the transaction body would turn this into a resolved
    // promise and fail this assertion.
    await expect(seeder.onApplicationBootstrap()).rejects.toThrow('unique constraint violation');

    expect(db.transaction).toHaveBeenCalledTimes(1);
    // The writes that ran before the failure did run — INSIDE the same transaction handle —
    // proving the failure happened mid-transaction, not before it opened.
    expect(handlers.createTaxGroupHandler.main).toHaveBeenCalledTimes(5);
    expect(handlers.createPositionHandler.main).toHaveBeenCalledTimes(9);
    expect(handlers.createTaxHandler.main).toHaveBeenCalledTimes(1);
    expect(handlers.createTaxPositionHandler.main).not.toHaveBeenCalled();
    for (const call of handlers.createTaxGroupHandler.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }
  });
});
