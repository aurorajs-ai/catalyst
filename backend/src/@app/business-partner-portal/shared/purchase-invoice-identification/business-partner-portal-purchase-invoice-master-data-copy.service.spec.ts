import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from './business-partner-portal-purchase-invoice-master-data-copy.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const PARTNER_ID = '22222222-2222-4222-8222-222222222222';
  const LEGAL_ENTITY_ID = '33333333-3333-4333-8333-333333333333';
  const FISCAL_POSITION_ID = '44444444-4444-4444-8444-444444444444';

  const findPartnerService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService;

  const partner = {
    id: PARTNER_ID,
    tin: 'B70000013',
    purchasesFiscalPositionId: FISCAL_POSITION_ID,
    tenant: { name: 'Acme Supplies SL' },
  };
  const invoice = {
    id: INVOICE_ID,
    supplierLegalName: 'ACME read by OCR',
    supplierTin: 'ESB70000013',
    fiscalPositionId: null as string | null,
    legalEntityLegalName: 'ENTITY read by OCR',
    legalEntityTin: 'A111',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findPartnerService.main.mockResolvedValue(partner);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        {
          provide: BusinessPartnerPortalFindBusinessPartnerByIdService,
          useValue: findPartnerService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService);
  });

  describe('supplier', () => {
    const copy = (overrides: Partial<typeof invoice> = {}, origin = 'IDENTIFICATION' as const) =>
      service.supplier({
        invoice: { ...invoice, ...overrides },
        businessPartnerId: PARTNER_ID,
        origin,
        accountId: null,
      });

    it('reads the partner with its tenant relation', async () => {
      await copy();

      expect(findPartnerService.main).toHaveBeenCalledWith(PARTNER_ID, {
        relations: { tenant: true },
      });
    });

    it('copies the tenant name, the master tin and the fiscal position, and leaves the address out', async () => {
      const { changes } = await copy();

      expect(changes).toEqual({
        supplierLegalName: 'Acme Supplies SL',
        supplierTin: 'B70000013',
        fiscalPositionId: FISCAL_POSITION_ID,
      });
      expect(
        Object.keys(changes).filter((key) => /address|city|postal|province|country/i.test(key)),
      ).toEqual([]);
    });

    it('keeps the invoice CIF out of the result when the master tin is NULL', async () => {
      findPartnerService.main.mockResolvedValue({ ...partner, tin: null });

      const { changes, trace } = await copy();

      expect(changes).not.toHaveProperty('supplierTin');
      expect(changes.supplierLegalName).toBe('Acme Supplies SL');
      expect(trace.detail.fields.map((field: { name: string }) => field.name)).not.toContain(
        'supplierTin',
      );
    });

    it('does not preselect the fiscal position when the invoice already has one', async () => {
      const { changes } = await copy({ fiscalPositionId: 'existing-position' });

      expect(changes).not.toHaveProperty('fiscalPositionId');
    });

    it('does not write a fiscal position when the partner has none', async () => {
      findPartnerService.main.mockResolvedValue({ ...partner, purchasesFiscalPositionId: null });

      const { changes } = await copy();

      expect(changes).not.toHaveProperty('fiscalPositionId');
    });

    it('builds a trace line with origin, id and previous/new value of every written field', async () => {
      const { trace } = await service.supplier({
        invoice,
        businessPartnerId: PARTNER_ID,
        origin: 'MANUAL_ASSIGNMENT',
        accountId: 'account-1',
      });

      expect(trace).toEqual({
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'SUPPLIER_DATA_COPIED',
        accountId: 'account-1',
        detail: {
          origin: 'MANUAL_ASSIGNMENT',
          businessPartnerId: PARTNER_ID,
          fields: [
            { name: 'supplierLegalName', previous: 'ACME read by OCR', next: 'Acme Supplies SL' },
            { name: 'supplierTin', previous: 'ESB70000013', next: 'B70000013' },
            { name: 'fiscalPositionId', previous: null, next: FISCAL_POSITION_ID },
          ],
        },
      });
    });
  });

  it('copies the CURRENT master values when the supplier is assigned again after the master changed', async () => {
    const first = await service.supplier({
      invoice,
      businessPartnerId: PARTNER_ID,
      origin: 'IDENTIFICATION',
      accountId: null,
    });
    expect(first.changes).toMatchObject({
      supplierLegalName: 'Acme Supplies SL',
      supplierTin: 'B70000013',
    });

    findPartnerService.main.mockResolvedValue({
      ...partner,
      tin: 'B99999999',
      tenant: { name: 'Acme Renamed SL' },
    });
    const second = await service.supplier({
      invoice: { ...invoice, ...first.changes },
      businessPartnerId: PARTNER_ID,
      origin: 'RE_IDENTIFICATION',
      accountId: null,
    });

    expect(second.changes).toMatchObject({
      supplierLegalName: 'Acme Renamed SL',
      supplierTin: 'B99999999',
    });
    expect(second.trace.detail.fields).toEqual(
      expect.arrayContaining([{ name: 'supplierTin', previous: 'B70000013', next: 'B99999999' }]),
    );
  });

  describe('legal entity', () => {
    const entity = { id: LEGAL_ENTITY_ID, name: 'ACME Sur', legalName: null, tin: 'A70000120' };
    const copy = (origin = 'IDENTIFICATION' as const) =>
      service.legalEntity({ invoice, legalEntityId: LEGAL_ENTITY_ID, origin, accountId: null });

    it('prefers the legal name over the name', async () => {
      findLegalEntityService.main.mockResolvedValue({ ...entity, legalName: 'ACME Sur SA' });

      const { changes } = await copy();

      expect(changes).toEqual({ legalEntityLegalName: 'ACME Sur SA', legalEntityTin: 'A70000120' });
    });

    it('falls back to the name when the legal name is NULL', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);

      const { changes } = await copy();

      expect(changes.legalEntityLegalName).toBe('ACME Sur');
    });

    it('leaves the invoice customer CIF out of the result when the master tin is NULL', async () => {
      findLegalEntityService.main.mockResolvedValue({ ...entity, tin: null });

      const { changes } = await copy();

      expect(changes).not.toHaveProperty('legalEntityTin');
    });

    it('copies the CURRENT master values when the legal entity is assigned again after the master changed', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);
      const first = await copy();

      findLegalEntityService.main.mockResolvedValue({
        ...entity,
        legalName: 'ACME Sur Renamed SA',
        tin: 'A99999999',
      });
      const second = await service.legalEntity({
        invoice: { ...invoice, ...first.changes },
        legalEntityId: LEGAL_ENTITY_ID,
        origin: 'RE_IDENTIFICATION',
        accountId: null,
      });

      expect(first.changes).toEqual({
        legalEntityLegalName: 'ACME Sur',
        legalEntityTin: 'A70000120',
      });
      expect(second.changes).toEqual({
        legalEntityLegalName: 'ACME Sur Renamed SA',
        legalEntityTin: 'A99999999',
      });
    });

    it('builds a trace line with previous and new values', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);

      const { trace } = await copy();

      expect(trace).toEqual({
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'LEGAL_ENTITY_DATA_COPIED',
        accountId: null,
        detail: {
          origin: 'IDENTIFICATION',
          legalEntityId: LEGAL_ENTITY_ID,
          fields: [
            { name: 'legalEntityLegalName', previous: 'ENTITY read by OCR', next: 'ACME Sur' },
            { name: 'legalEntityTin', previous: 'A111', next: 'A70000120' },
          ],
        },
      });
    });
  });
});
