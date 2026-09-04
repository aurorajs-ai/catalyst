import { BillerTariffFeeModeEnum } from '@api/graphql';
import { BillerCreateTariffHandler, BillerGetTariffsHandler } from '@app/biller/tariff';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { BILLER_DEFAULT_TARIFFS } from './biller-tariff.seed';
import { BillerTariffSeeder } from './biller-tariff.seeder';

describe('BillerTariffSeeder', () => {
  let seeder: BillerTariffSeeder;
  const getTariffsHandler = { main: jest.fn() };
  const createTariffHandler = { main: jest.fn() };
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(async () => {
    jest.clearAllMocks();
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerTariffSeeder,
        { provide: BillerGetTariffsHandler, useValue: getTariffsHandler },
        { provide: BillerCreateTariffHandler, useValue: createTariffHandler },
      ],
    }).compile();

    seeder = moduleRef.get(BillerTariffSeeder);
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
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

  it('seeds the annual default at 15.00 and the pay-per-use default at 2.00, each with a distinct code', () => {
    const [annualDefault, payPerUseDefault] = BILLER_DEFAULT_TARIFFS;

    expect(annualDefault.feeMode).toBe(BillerTariffFeeModeEnum.ANNUAL);
    expect(annualDefault.feeAmount).toBe(15.0);
    expect(payPerUseDefault.feeMode).toBe(BillerTariffFeeModeEnum.PAY_PER_USE);
    expect(payPerUseDefault.feeAmount).toBe(2.0);

    expect(payPerUseDefault.code).toEqual(expect.any(String));
    expect(payPerUseDefault.code.length).toBeGreaterThan(0);
    expect(annualDefault.code).not.toBe(payPerUseDefault.code);
  });

  it('creates only the missing default when the table already holds the other one', async () => {
    const [annualDefault, payPerUseDefault] = BILLER_DEFAULT_TARIFFS;
    getTariffsHandler.main.mockResolvedValue([annualDefault]);
    createTariffHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createTariffHandler.main).toHaveBeenCalledTimes(1);
    expect(createTariffHandler.main).toHaveBeenCalledWith(payPerUseDefault);
  });

  it('writes nothing when every default already exists, even alongside a custom row', async () => {
    getTariffsHandler.main.mockResolvedValue([
      ...BILLER_DEFAULT_TARIFFS,
      { id: 'existing-1', name: 'Tarifa personalizada' },
    ]);

    await seeder.onApplicationBootstrap();

    expect(createTariffHandler.main).not.toHaveBeenCalled();
  });

  it('writes nothing when a seeded default was edited to a different feeAmount, because presence is decided on id alone', async () => {
    const [annualDefault, payPerUseDefault] = BILLER_DEFAULT_TARIFFS;
    getTariffsHandler.main.mockResolvedValue([
      { ...annualDefault, feeAmount: 999.99 }, // same fixed id, an operator's edited amount
      payPerUseDefault,
    ]);

    await seeder.onApplicationBootstrap();

    expect(createTariffHandler.main).not.toHaveBeenCalled();
  });

  it('never crashes boot: a throwing get handler is logged and swallowed, no defaults are created', async () => {
    getTariffsHandler.main.mockRejectedValue(new Error('db not ready'));

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(createTariffHandler.main).not.toHaveBeenCalled();
    expect(loggerErrorSpy).toHaveBeenCalled();
  });

  it('never crashes boot: a throwing create handler is logged per failing row, remaining defaults still seed', async () => {
    getTariffsHandler.main.mockResolvedValue([]);
    createTariffHandler.main.mockImplementation((payload: { id: string }) => {
      if (payload.id === BILLER_DEFAULT_TARIFFS[0].id) {
        return Promise.reject(new Error('constraint violation'));
      }
      return Promise.resolve({});
    });

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(createTariffHandler.main).toHaveBeenCalledTimes(BILLER_DEFAULT_TARIFFS.length);
    expect(loggerErrorSpy).toHaveBeenCalled();
  });
});
