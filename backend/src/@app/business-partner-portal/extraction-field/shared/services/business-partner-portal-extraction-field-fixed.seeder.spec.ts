import {
  BusinessPartnerPortalCreateExtractionFieldsHandler,
  BusinessPartnerPortalGetExtractionFieldsHandler,
} from '@app/business-partner-portal/extraction-field/index.js';
import { DRIZZLE_CONNECTION, type QueryStatement } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';

import { BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED } from './business-partner-portal-extraction-field-fixed-seed.data.js';
import { BusinessPartnerPortalExtractionFieldFixedSeeder } from './business-partner-portal-extraction-field-fixed.seeder.js';

/** A fake `DRIZZLE_CONNECTION`: `transaction()` invokes the callback with a distinguishable
 * marker standing in for the real Drizzle `tx` handle. */
function createDbConnection() {
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<void>) => callback(tx)),
  };
  return { db, tx };
}

function createHandlers() {
  return {
    get: { main: vi.fn() },
    create: { main: vi.fn().mockResolvedValue(true) },
  };
}

async function buildSeeder(
  handlers: ReturnType<typeof createHandlers>,
  db: ReturnType<typeof createDbConnection>['db'],
): Promise<BusinessPartnerPortalExtractionFieldFixedSeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      BusinessPartnerPortalExtractionFieldFixedSeeder,
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: BusinessPartnerPortalGetExtractionFieldsHandler, useValue: handlers.get },
      { provide: BusinessPartnerPortalCreateExtractionFieldsHandler, useValue: handlers.create },
    ],
  }).compile();

  return moduleRef.get(BusinessPartnerPortalExtractionFieldFixedSeeder);
}

describe('BusinessPartnerPortalExtractionFieldFixedSeeder', () => {
  it('gates on a FIXED row only, so CUSTOM rows alone never skip the seed', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([]);
    const { db } = createDbConnection();

    await (await buildSeeder(handlers, db)).onApplicationBootstrap();

    expect(handlers.get.main).toHaveBeenCalledWith({
      where: { origin: { eq: 'FIXED' } },
      limit: 1,
    } satisfies QueryStatement);
    expect(handlers.create.main).toHaveBeenCalledTimes(1);
  });

  it('writes nothing and never opens a transaction when a FIXED row exists', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([{ id: 'existing-fixed-row' }]);
    const { db } = createDbConnection();

    await (await buildSeeder(handlers, db)).onApplicationBootstrap();

    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.create.main).not.toHaveBeenCalled();
  });

  it('writes the 21 rows in ONE createBatch inside ONE transaction', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([]);
    const { db, tx } = createDbConnection();

    await (await buildSeeder(handlers, db)).onApplicationBootstrap();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(handlers.create.main).toHaveBeenCalledTimes(1);

    const [payload, handlerMeta] = handlers.create.main.mock.calls[0];
    expect(payload).toEqual(BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED);
    expect(payload).toHaveLength(21);
    expect(handlerMeta?.repositoryOptions?.transaction).toBe(tx);
  });

  it('lets a write failure escape onApplicationBootstrap(), so the boot fails and Drizzle rolls back', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([]);
    handlers.create.main.mockRejectedValue(new Error('unique constraint violation'));
    const { db } = createDbConnection();

    await expect((await buildSeeder(handlers, db)).onApplicationBootstrap()).rejects.toThrow(
      'unique constraint violation',
    );
  });
});
