import { BillerTariffFeeModeEnum } from '@api/graphql';
import { BillerCreateTariffHandler, BillerGetTariffsHandler } from '@app/biller/tariff';
import { Test } from '@nestjs/testing';

import { BILLER_DEFAULT_TARIFFS } from './biller-tariff.seed';
import { BillerTariffSeeder } from './biller-tariff.seeder';

describe('BillerTariffSeeder', () => {
  let seeder: BillerTariffSeeder;
  const getTariffsHandler = { main: jest.fn() };
  const createTariffHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerTariffSeeder,
        { provide: BillerGetTariffsHandler, useValue: getTariffsHandler },
        { provide: BillerCreateTariffHandler, useValue: createTariffHandler },
      ],
    }).compile();

    seeder = moduleRef.get(BillerTariffSeeder);
  });

  it('creates one row per default tariff when the table is empty', async () => {
    getTariffsHandler.main.mockResolvedValue([]);
    createTariffHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createTariffHandler.main).toHaveBeenCalledTimes(BILLER_DEFAULT_TARIFFS.length);
    for (const tariff of BILLER_DEFAULT_TARIFFS) {
      expect(createTariffHandler.main).toHaveBeenCalledWith(tariff);
    }

    // The two fee modes are the only ones the domain supports; the seed must demonstrate
    // both, not just repeat one of them under two different names.
    const seededFeeModes = createTariffHandler.main.mock.calls.map(([payload]) => payload.feeMode);
    expect(seededFeeModes.filter((mode) => mode === BillerTariffFeeModeEnum.ANNUAL)).toHaveLength(1);
    expect(seededFeeModes.filter((mode) => mode === BillerTariffFeeModeEnum.PAY_PER_USE)).toHaveLength(
      1,
    );
  });

  it('writes nothing when the table already holds rows — the database is the source of truth', async () => {
    getTariffsHandler.main.mockResolvedValue([
      { id: 'existing-1', name: 'Tarifa personalizada' },
    ]);

    await seeder.onApplicationBootstrap();

    expect(createTariffHandler.main).not.toHaveBeenCalled();
  });

  it('never crashes boot: a throwing get handler is logged and swallowed, no defaults are created', async () => {
    getTariffsHandler.main.mockRejectedValue(new Error('db not ready'));

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(createTariffHandler.main).not.toHaveBeenCalled();
  });

  it('never crashes boot: a throwing create handler is logged and swallowed, remaining defaults still seed', async () => {
    getTariffsHandler.main.mockResolvedValue([]);
    createTariffHandler.main.mockImplementation((payload: { id: string }) => {
      if (payload.id === BILLER_DEFAULT_TARIFFS[0].id) {
        return Promise.reject(new Error('constraint violation'));
      }
      return Promise.resolve({});
    });

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(createTariffHandler.main).toHaveBeenCalledTimes(BILLER_DEFAULT_TARIFFS.length);
  });
});
