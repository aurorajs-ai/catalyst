import { BillerCreateBillingCycleHandler, BillerGetBillingCyclesHandler } from '@app/biller/billing-cycle';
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

  it('creates the missing default when the table only holds the other one', async () => {
    getBillingCyclesHandler.main.mockResolvedValue([c01Default]);
    createBillingCycleHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createBillingCycleHandler.main).toHaveBeenCalledTimes(1);
    expect(createBillingCycleHandler.main).toHaveBeenCalledWith(generalDefault);
  });

  it('leaves an edited default row untouched, because presence is decided on id alone', async () => {
    getBillingCyclesHandler.main.mockResolvedValue([
      { ...c01Default, name: 'Ciclo renombrado por el operador' },
      generalDefault,
    ]);

    await seeder.onApplicationBootstrap();

    expect(createBillingCycleHandler.main).not.toHaveBeenCalled();
  });

  it('recreates a single deleted default and leaves the other default untouched', async () => {
    // GENERAL was deleted; C01 still exists and must not be re-created alongside it.
    getBillingCyclesHandler.main.mockResolvedValue([c01Default]);
    createBillingCycleHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createBillingCycleHandler.main).toHaveBeenCalledTimes(1);
    expect(createBillingCycleHandler.main).toHaveBeenCalledWith(generalDefault);
    expect(createBillingCycleHandler.main).not.toHaveBeenCalledWith(c01Default);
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

    expect(createBillingCycleHandler.main).toHaveBeenCalledTimes(BILLER_DEFAULT_BILLING_CYCLES.length);
    expect(loggerErrorSpy).toHaveBeenCalled();
  });
});
