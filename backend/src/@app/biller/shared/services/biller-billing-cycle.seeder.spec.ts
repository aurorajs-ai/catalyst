import {
  BillerCreateBillingCycleHandler,
  BillerGetBillingCyclesHandler,
} from '@app/biller/billing-cycle';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { BILLER_DEFAULT_BILLING_CYCLES } from './biller-billing-cycle.seed';
import { BillerBillingCycleSeeder } from './biller-billing-cycle.seeder';

describe('BillerBillingCycleSeeder', () => {
  let seeder: BillerBillingCycleSeeder;
  const getBillingCyclesHandler = { main: jest.fn() };
  const createBillingCycleHandler = { main: jest.fn() };
  let loggerErrorSpy: jest.SpyInstance;

  const [c01Default, generalDefault] = BILLER_DEFAULT_BILLING_CYCLES;

  beforeEach(async () => {
    jest.clearAllMocks();
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerBillingCycleSeeder,
        { provide: BillerGetBillingCyclesHandler, useValue: getBillingCyclesHandler },
        { provide: BillerCreateBillingCycleHandler, useValue: createBillingCycleHandler },
      ],
    }).compile();

    seeder = moduleRef.get(BillerBillingCycleSeeder);
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('creates only the default missing by id when the other one is already present', async () => {
    getBillingCyclesHandler.main.mockResolvedValue([c01Default]);
    createBillingCycleHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createBillingCycleHandler.main).toHaveBeenCalledTimes(1);
    expect(createBillingCycleHandler.main).toHaveBeenCalledWith(generalDefault);
    expect(createBillingCycleHandler.main).not.toHaveBeenCalledWith(c01Default);
  });

  it('leaves an edited default row untouched, because presence is decided on id alone', async () => {
    getBillingCyclesHandler.main.mockResolvedValue([
      { ...c01Default, name: 'Ciclo renombrado por el operador' },
      generalDefault,
    ]);

    await seeder.onApplicationBootstrap();

    expect(createBillingCycleHandler.main).not.toHaveBeenCalled();
  });

  it('logs and continues when one default fails to seed, so the remaining default still seeds', async () => {
    getBillingCyclesHandler.main.mockResolvedValue([]);
    createBillingCycleHandler.main.mockImplementation((payload: { id: string }) => {
      if (payload.id === c01Default.id) {
        return Promise.reject(new Error('constraint violation'));
      }
      return Promise.resolve({});
    });

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(createBillingCycleHandler.main).toHaveBeenCalledTimes(
      BILLER_DEFAULT_BILLING_CYCLES.length,
    );
    expect(loggerErrorSpy).toHaveBeenCalled();
  });
});
