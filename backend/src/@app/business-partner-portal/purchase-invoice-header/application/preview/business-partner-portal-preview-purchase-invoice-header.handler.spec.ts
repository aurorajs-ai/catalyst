// The derivation and the input builder are REAL: only the reads behind the context are faked, so the
// assertions fail when the handler stops deriving from the payload or starts writing.
import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum as EventType,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/delete/business-partner-portal-delete-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/create/business-partner-portal-create-purchase-invoice-position.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/delete/business-partner-portal-delete-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/create/business-partner-portal-create-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/delete/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from '../../shared/services/business-partner-portal-purchase-invoice-header-edition.service.js';
import { BusinessPartnerPortalPurchaseInvoiceReviewContextService } from '../../shared/services/business-partner-portal-purchase-invoice-review-context.service.js';
import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler } from './business-partner-portal-preview-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler', () => {
  let handler: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler;

  const contextService = { load: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };
  const VAT_21 = {
    id: 'vat-21',
    code: 'VAT21',
    percentage: 21,
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    fiscalPositionIds: [],
  };

  /** Every collaborator that could write: none of them may be touched by a preview. */
  const writers = {
    transaction: vi.fn(),
    createPosition: { main: vi.fn() },
    updatePosition: { main: vi.fn() },
    deletePosition: { main: vi.fn() },
    createPositionTax: { main: vi.fn() },
    updatePositionTax: { main: vi.fn() },
    deletePositionTax: { main: vi.fn() },
    createBreakdown: { main: vi.fn() },
    updateBreakdown: { main: vi.fn() },
    deleteBreakdown: { main: vi.fn() },
    edition: { persist: vi.fn(), prepare: vi.fn(), afterCommit: vi.fn() },
  };

  const readContext = (overrides: object = {}) => ({
    invoice: { id: 'inv-1', fiscalPositionId: null },
    totalAmount: 121,
    legalEntity: {
      administrativeAreaLevel1Id: null,
      sendWithUnmatchedTaxes: false,
      rowAmountTolerance: 0.02,
      totalAmountTolerance: 0.1,
    },
    catalog: [VAT_21],
    stored: { positions: [], positionTaxes: [], breakdowns: [] },
    readBreakdowns: [],
    supplierTin: { read: 'B-READ', master: 'B-OTHER' },
    customerTin: { hasLegalEntity: true, read: null },
    ...overrides,
  });

  const payload = (
    overrides: Partial<BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput> = {},
  ): BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput => ({
    id: 'inv-1',
    legalEntityId: 'le-2',
    businessPartnerId: 'partner-2',
    fiscalPositionId: null,
    hasManualTaxAmounts: false,
    positions: [{ id: 'pos-1', positionTotal: 100, taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] }],
    taxBreakdownAmounts: [],
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    contextService.load.mockResolvedValue(readContext());

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler,
        { provide: BusinessPartnerPortalPurchaseInvoiceReviewContextService, useValue: contextService },
        { provide: DRIZZLE_CONNECTION, useValue: { transaction: writers.transaction } },
        { provide: BusinessPartnerPortalCreatePurchaseInvoicePositionService, useValue: writers.createPosition },
        { provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService, useValue: writers.updatePosition },
        { provide: BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService, useValue: writers.deletePosition },
        { provide: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService, useValue: writers.createPositionTax },
        { provide: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService, useValue: writers.updatePositionTax },
        { provide: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService, useValue: writers.deletePositionTax },
        { provide: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService, useValue: writers.createBreakdown },
        { provide: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService, useValue: writers.updateBreakdown },
        { provide: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService, useValue: writers.deleteBreakdown },
        { provide: BusinessPartnerPortalPurchaseInvoiceHeaderEditionService, useValue: writers.edition },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler);
  });

  it('loads the context with the supplier and the legal entity of the payload and the caller meta', async () => {
    await handler.main(payload(), handlerMeta);

    expect(contextService.load).toHaveBeenCalledWith(
      'inv-1',
      { businessPartnerId: 'partner-2', legalEntityId: 'le-2' },
      handlerMeta,
    );
  });

  it('returns the derivation of the payload: line tax, breakdown row, subtotal, tax amount and expected total', async () => {
    const result = await handler.main(payload(), handlerMeta);

    expect(result.positions).toEqual([
      {
        id: 'pos-1',
        taxes: [{ id: 'ptx-1', taxId: 'vat-21', label: null, percentage: 21, amount: 21 }],
      },
    ]);
    expect(result.taxBreakdowns).toEqual([
      { key: 'vat-21', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
    ]);
    expect(result).toMatchObject({
      subtotal: 100,
      taxAmount: 21,
      expectedTotalAmount: 121,
      totalAmount: 121,
      warnings: [
        {
          code: EventType.SUPPLIER_TIN_MISMATCH,
          detail: { readTin: 'B-READ', supplierTin: 'B-OTHER' },
        },
      ],
      supplierTin: { verdict: 'MISMATCH', readTin: 'B-READ', masterTin: 'B-OTHER' },
      legalEntityTin: { verdict: 'NO_VERDICT', readTin: null },
    });
  });

  it('uses the manual amount of the payload in manual mode and warns beyond the tolerance', async () => {
    const result = await handler.main(
      payload({
        hasManualTaxAmounts: true,
        taxBreakdownAmounts: [{ key: 'vat-21', amount: 25 }],
      }),
      handlerMeta,
    );

    expect(result.taxBreakdowns[0].amount).toBe(25);
    expect(result.warnings.map(({ code }) => code)).toContain(EventType.TAX_AMOUNT_MISMATCH);
  });

  it('an invoice with no legal entity and none selected gets the WITHOUT_LEGAL_ENTITY verdict', async () => {
    contextService.load.mockResolvedValue(
      readContext({ customerTin: { hasLegalEntity: false, read: 'A-READ' } }),
    );

    const result = await handler.main(payload({ legalEntityId: null }), handlerMeta);

    expect(result.legalEntityTin).toEqual({ verdict: 'WITHOUT_LEGAL_ENTITY', readTin: 'A-READ' });
  });

  it('returns the read rows no derived row explains (CORVELA: lines without taxes, one row with only an amount)', async () => {
    contextService.load.mockResolvedValue(
      readContext({
        readBreakdowns: [{ taxId: null, label: null, percentage: null, base: null, amount: 23.73 }],
      }),
    );

    const result = await handler.main(
      payload({ positions: [{ id: 'pos-1', positionTotal: 100, taxes: [] }] }),
    );

    expect(result.unassignedReadTaxBreakdowns).toEqual([
      { label: null, percentage: null, base: null, amount: 23.73 },
    ]);
    expect(result.taxBreakdowns).toEqual([]);
  });

  it('writes nothing: no transaction and no create, update or delete service is called', async () => {
    await handler.main(payload(), handlerMeta);

    expect(writers.transaction).not.toHaveBeenCalled();
    for (const writer of [
      writers.createPosition,
      writers.updatePosition,
      writers.deletePosition,
      writers.createPositionTax,
      writers.updatePositionTax,
      writers.deletePositionTax,
      writers.createBreakdown,
      writers.updateBreakdown,
      writers.deleteBreakdown,
    ]) {
      expect(writer.main).not.toHaveBeenCalled();
    }
    expect(writers.edition.persist).not.toHaveBeenCalled();
    expect(writers.edition.afterCommit).not.toHaveBeenCalled();
  });
});
