import { BillerKeysEnum } from '@api/biller/shared';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { Test } from '@nestjs/testing';

import { BillerBillingParameterReaderService } from './biller-billing-parameter-reader.service';

describe('BillerBillingParameterReaderService', () => {
  const keyValueConfig = { getKeyValue: jest.fn(), setKeyValue: jest.fn() };
  let service: BillerBillingParameterReaderService;

  const VALUES_BY_KEY: Record<string, unknown> = {
    [BillerKeysEnum.BILLING_VAT_RATE]: 0.21,
    [BillerKeysEnum.BILLING_VAT_ROUNDING]: 'TOTAL',
    [BillerKeysEnum.BILLING_DUE_DAYS]: 30,
    [BillerKeysEnum.BILLING_INVOICE_NUMBER_FORMAT]: 'FRA-{seq}-{period}',
    [BillerKeysEnum.BILLING_PRORATION_BASE]: 'MONTHLY',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BillerBillingParameterReaderService,
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
      ],
    }).compile();

    service = moduleRef.get(BillerBillingParameterReaderService);
  });

  it('produces a complete parameter snapshot when the port returns a value for each of the five keys', async () => {
    keyValueConfig.getKeyValue.mockImplementation((key: string) =>
      Promise.resolve(VALUES_BY_KEY[key]),
    );

    const parameters = await service.main();

    expect(parameters).toEqual({
      vatRate: 0.21,
      vatRounding: 'TOTAL',
      dueDays: 30,
      invoiceNumberFormat: 'FRA-{seq}-{period}',
      prorationBase: 'MONTHLY',
    });
  });

  it.each([
    BillerKeysEnum.BILLING_VAT_RATE,
    BillerKeysEnum.BILLING_VAT_ROUNDING,
    BillerKeysEnum.BILLING_DUE_DAYS,
    BillerKeysEnum.BILLING_INVOICE_NUMBER_FORMAT,
    BillerKeysEnum.BILLING_PRORATION_BASE,
  ])('throws naming "%s" when that key returns null', async (missingKey) => {
    keyValueConfig.getKeyValue.mockImplementation((key: string) =>
      Promise.resolve(key === missingKey ? null : VALUES_BY_KEY[key]),
    );

    await expect(service.main()).rejects.toThrow(missingKey);
  });
});
