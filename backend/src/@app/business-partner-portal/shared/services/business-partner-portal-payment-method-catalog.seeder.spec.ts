import {
  BusinessPartnerPortalCreatePaymentMethodHandler,
  BusinessPartnerPortalGetPaymentMethodsHandler,
} from '@app/business-partner-portal/payment-method/index.js';
import { DRIZZLE_CONNECTION, type QueryStatement } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';

import { BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG } from './business-partner-portal-payment-method-catalog-seed.data.js';
import { BusinessPartnerPortalPaymentMethodCatalogSeeder } from './business-partner-portal-payment-method-catalog.seeder.js';

/** A fake `DRIZZLE_CONNECTION`: `transaction()` invokes the callback with a distinguishable
 * marker standing in for the real Drizzle `tx` handle, so tests can assert the SAME marker
 * travels into every create call's `handlerMeta.repositoryOptions.transaction`. */
function createDbConnection() {
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<void>) => callback(tx)),
  };
  return { db, tx };
}

async function buildSeeder(
  handlers: { get: { main: ReturnType<typeof vi.fn> }; create: { main: ReturnType<typeof vi.fn> } },
  db: ReturnType<typeof createDbConnection>['db'],
): Promise<BusinessPartnerPortalPaymentMethodCatalogSeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      BusinessPartnerPortalPaymentMethodCatalogSeeder,
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: BusinessPartnerPortalGetPaymentMethodsHandler, useValue: handlers.get },
      { provide: BusinessPartnerPortalCreatePaymentMethodHandler, useValue: handlers.create },
    ],
  }).compile();

  return moduleRef.get(BusinessPartnerPortalPaymentMethodCatalogSeeder);
}

function createHandlers() {
  return {
    get: { main: vi.fn() },
    create: { main: vi.fn().mockResolvedValue({}) },
  };
}

describe('BusinessPartnerPortalPaymentMethodCatalogSeeder', () => {
  it('seeds all 17 payment methods on an empty table, inside one transaction', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([]);
    const { db, tx } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(handlers.get.main).toHaveBeenCalledWith({ limit: 1 } satisfies QueryStatement);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(handlers.create.main).toHaveBeenCalledTimes(17);

    for (const call of handlers.create.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }

    const created = handlers.create.main.mock.calls.map((call) => call[0]);
    expect(created.map((row) => row.id)).toEqual(
      BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG.map((row) => row.id),
    );
    for (const row of created) {
      expect(row.isActive).toBe(true);
    }
  });

  it('creates nothing and never opens a transaction when a payment method already exists', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([{ id: 'existing-payment-method' }]);
    const { db } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);
    await seeder.onApplicationBootstrap();

    expect(db.transaction).not.toHaveBeenCalled();
    expect(handlers.create.main).not.toHaveBeenCalled();
  });

  it('lets a mid-transaction write failure escape onApplicationBootstrap(), so Drizzle rolls back', async () => {
    const handlers = createHandlers();
    handlers.get.main.mockResolvedValue([]);
    handlers.create.main
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('unique constraint violation'));
    const { db, tx } = createDbConnection();

    const seeder = await buildSeeder(handlers, db);

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow('unique constraint violation');

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(handlers.create.main).toHaveBeenCalledTimes(2);
    for (const call of handlers.create.main.mock.calls) {
      expect(call[1]?.repositoryOptions?.transaction).toBe(tx);
    }
  });
});
