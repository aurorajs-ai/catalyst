import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/index.js';
import { FiscalGetTaxesService } from '@app/fiscal/tax/index.js';
import { Test } from '@nestjs/testing';
import { FiscalPurchaseTaxReaderAdapter } from './fiscal-purchase-tax-reader.adapter.js';

describe('FiscalPurchaseTaxReaderAdapter', () => {
  const COUNTRY_ID = 'country-es';
  const getTaxesService = { main: vi.fn() };
  const getTaxPositionsService = { main: vi.fn() };
  let adapter: FiscalPurchaseTaxReaderAdapter;

  const fiscalTax = (overrides: Record<string, unknown>) => ({
    id: 'tax-1',
    code: 'S1',
    percentage: '21.00',
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    // Fields the consumer must never see:
    scope: 'PURCHASES',
    externalId: 'SAP-S1',
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        FiscalPurchaseTaxReaderAdapter,
        { provide: FiscalGetTaxesService, useValue: getTaxesService },
        { provide: FiscalGetTaxesPositionsService, useValue: getTaxPositionsService },
      ],
    }).compile();

    adapter = moduleRef.get(FiscalPurchaseTaxReaderAdapter);
  });

  it('asks only for the active purchase-side taxes of the country', async () => {
    getTaxesService.main.mockResolvedValue([]);

    await adapter.findActivePurchaseTaxesByCountry(COUNTRY_ID);

    expect(getTaxesService.main).toHaveBeenCalledWith({
      where: {
        and: [
          { countryId: { eq: COUNTRY_ID } },
          { scope: { eq: 'PURCHASES' } },
          { isActive: { eq: true } },
        ],
      },
    });
  });

  it('projects each tax to the minimal DTO, with the percentage as a number and its fiscal positions', async () => {
    getTaxesService.main.mockResolvedValue([
      fiscalTax({ id: 'tax-1' }),
      fiscalTax({
        id: 'tax-2',
        code: 'W15',
        percentage: '15.00',
        category: 'WITHHOLDING',
        administrativeAreaLevel1Id: 'region-1',
      }),
    ]);
    getTaxPositionsService.main.mockResolvedValue([
      { taxId: 'tax-1', positionId: 'position-a' },
      { taxId: 'tax-1', positionId: 'position-b' },
    ]);

    const result = await adapter.findActivePurchaseTaxesByCountry(COUNTRY_ID);

    expect(getTaxPositionsService.main).toHaveBeenCalledWith({
      where: { taxId: { in: ['tax-1', 'tax-2'] } },
    });
    expect(result).toEqual([
      {
        id: 'tax-1',
        code: 'S1',
        percentage: 21,
        category: 'STANDARD_VAT',
        administrativeAreaLevel1Id: null,
        fiscalPositionIds: ['position-a', 'position-b'],
      },
      {
        id: 'tax-2',
        code: 'W15',
        percentage: 15,
        category: 'WITHHOLDING',
        administrativeAreaLevel1Id: 'region-1',
        fiscalPositionIds: [],
      },
    ]);
  });

  describe('findActivePurchaseTaxesByIds', () => {
    it('asks only for the active purchase-side taxes among the ids', async () => {
      getTaxesService.main.mockResolvedValue([]);

      await adapter.findActivePurchaseTaxesByIds(['tax-1', 'tax-2']);

      expect(getTaxesService.main).toHaveBeenCalledWith({
        where: {
          and: [
            { id: { in: ['tax-1', 'tax-2'] } },
            { scope: { eq: 'PURCHASES' } },
            { isActive: { eq: true } },
          ],
        },
      });
    });

    it('projects the taxes found like the by-country read, with their fiscal positions', async () => {
      getTaxesService.main.mockResolvedValue([
        fiscalTax({ id: 'tax-2', code: 'W15', percentage: '15.00', category: 'WITHHOLDING' }),
      ]);
      getTaxPositionsService.main.mockResolvedValue([{ taxId: 'tax-2', positionId: 'position-a' }]);

      const result = await adapter.findActivePurchaseTaxesByIds(['tax-2', 'retired-tax']);

      expect(getTaxPositionsService.main).toHaveBeenCalledWith({
        where: { taxId: { in: ['tax-2'] } },
      });
      expect(result).toEqual([
        {
          id: 'tax-2',
          code: 'W15',
          percentage: 15,
          category: 'WITHHOLDING',
          administrativeAreaLevel1Id: null,
          fiscalPositionIds: ['position-a'],
        },
      ]);
    });

    it('returns an empty list without any query when there are no ids', async () => {
      expect(await adapter.findActivePurchaseTaxesByIds([])).toEqual([]);
      expect(getTaxesService.main).not.toHaveBeenCalled();
      expect(getTaxPositionsService.main).not.toHaveBeenCalled();
    });
  });

  it('does not read the pivot when the country has no taxes', async () => {
    getTaxesService.main.mockResolvedValue([]);

    const result = await adapter.findActivePurchaseTaxesByCountry(COUNTRY_ID);

    expect(result).toEqual([]);
    expect(getTaxPositionsService.main).not.toHaveBeenCalled();
  });
});
