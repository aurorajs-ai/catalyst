import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import { TOOLS_CUSTOM_FIELD_VALUE_STORE } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from './business-partner-portal-extraction-step-two-current-values.service.js';

describe('BusinessPartnerPortalExtractionStepTwoCurrentValuesService', () => {
  const findInvoiceService = { main: vi.fn() };
  const getPositionsService = { main: vi.fn() };
  const getBreakdownsService = { main: vi.fn() };
  const valueStore = { readByKey: vi.fn() };
  const handlerMeta = { repositoryOptions: { transaction: 'TX' } };
  let service: BusinessPartnerPortalExtractionStepTwoCurrentValuesService;

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      supplierInvoiceNumber: 'F-1',
      invoiceDate: '2026-10-01',
    });
    getPositionsService.main.mockResolvedValue([
      { id: 'pos-1', positionNumber: 1, description: 'Flight', quantity: '2.00' },
      { id: 'pos-2', positionNumber: 2, description: 'Hotel', quantity: '1.00' },
    ]);
    getBreakdownsService.main.mockResolvedValue([
      { id: 'brk-a', percentage: '21.00', base: '100.00', amount: '21.00' },
      { id: 'brk-b', percentage: '0.00', base: '30.00', amount: '0.00' },
    ]);
    valueStore.readByKey.mockImplementation(async (entityType: string, itemId: string) => {
      if (entityType === 'BusinessPartnerPortalPurchaseInvoiceHeader')
        return { agencyCode: 'MAD01' };
      return itemId === 'pos-2' ? { locator: 'ABC' } : {};
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
          useValue: getPositionsService,
        },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
          useValue: getBreakdownsService,
        },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: valueStore },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoCurrentValuesService);
  });

  it('reads the header columns and the header custom values', async () => {
    const current = await service.main('inv-1');

    expect(current.header.fixed).toMatchObject({
      supplierInvoiceNumber: 'F-1',
      invoiceDate: '2026-10-01',
    });
    expect(current.header.custom).toEqual({ agencyCode: 'MAD01' });
  });

  it('reads the stored tax breakdown rows in the order they were read, numbered from 1', async () => {
    const current = await service.main('inv-1', handlerMeta as never);

    expect(getBreakdownsService.main).toHaveBeenCalledWith(
      {
        where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } },
        order: [{ field: 'rowId', dir: 'asc' }],
      },
      undefined,
      handlerMeta,
    );
    expect(current.taxBreakdowns).toEqual([
      {
        id: 'brk-a',
        breakdownNumber: 1,
        fixed: { percentage: '21.00', base: '100.00', amount: '21.00' },
      },
      {
        id: 'brk-b',
        breakdownNumber: 2,
        fixed: { percentage: '0.00', base: '30.00', amount: '0.00' },
      },
    ]);
  });

  it('reads every stored position with its own columns and custom values', async () => {
    const current = await service.main('inv-1');

    expect(current.positions).toEqual([
      expect.objectContaining({
        id: 'pos-1',
        positionNumber: 1,
        fixed: expect.objectContaining({ description: 'Flight', quantity: '2.00' }),
        custom: {},
      }),
      expect.objectContaining({
        id: 'pos-2',
        positionNumber: 2,
        fixed: expect.objectContaining({ description: 'Hotel' }),
        custom: { locator: 'ABC' },
      }),
    ]);
  });

  it('asks for the positions of this invoice in position order', async () => {
    await service.main('inv-1');

    expect(getPositionsService.main).toHaveBeenCalledWith(
      {
        where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } },
        order: [{ field: 'positionNumber', dir: 'asc' }],
      },
      undefined,
      undefined,
    );
  });

  it('reads the custom values of the header and of the positions under their own entity types', async () => {
    await service.main('inv-1');

    expect(valueStore.readByKey).toHaveBeenCalledWith(
      'BusinessPartnerPortalPurchaseInvoiceHeader',
      'inv-1',
      undefined,
    );
    expect(valueStore.readByKey).toHaveBeenCalledWith(
      'BusinessPartnerPortalPurchaseInvoicePosition',
      'pos-1',
      undefined,
    );
  });

  it('passes the caller handler meta, and its transaction, to every read', async () => {
    await service.main('inv-1', handlerMeta as never);

    expect(findInvoiceService.main).toHaveBeenCalledWith('inv-1', {}, handlerMeta);
    expect(getPositionsService.main.mock.calls[0]![2]).toBe(handlerMeta);
    for (const [, , options] of valueStore.readByKey.mock.calls) {
      expect(options).toBe(handlerMeta.repositoryOptions);
    }
  });

  it('returns no position for an invoice without any', async () => {
    getPositionsService.main.mockResolvedValue([]);

    expect((await service.main('inv-1')).positions).toEqual([]);
  });
});
