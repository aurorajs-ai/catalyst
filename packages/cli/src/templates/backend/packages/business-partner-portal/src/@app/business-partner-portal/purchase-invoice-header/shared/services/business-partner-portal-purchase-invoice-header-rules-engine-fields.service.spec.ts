import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService', () => {
  const INVOICE_ID = 'invoice-1';
  const PARTNER_ID = 'partner-1';
  const options = { transaction: { tag: 'savepoint' } } as unknown as RepositoryOptions;

  const findInvoiceService = { main: vi.fn() };
  const getPartnersService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService;

  // The persisted invoice: what an action writes is what a later fact reads.
  let stored: Record<string, unknown>;
  const staleItem = (): Item => ({
    id: INVOICE_ID,
    stateId: 'state-extracted',
    businessPartnerId: null,
    legalEntityId: 'legal-entity-1',
  });
  const supplier = {
    id: PARTNER_ID,
    externalId: 'S-100',
    tin: 'ES-B12345678',
    email: 'billing@supplier.test',
    tenant: { name: 'Acme Supplies' },
  };

  const field = (code: string) => {
    const found = service.fields().find((f) => f.code === code);
    if (!found) throw new Error(`field ${code} is not declared`);
    return found;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    stored = {
      id: INVOICE_ID,
      stateId: 'state-extracted',
      state: { code: 'EXTRACTED' },
      businessPartnerId: null,
      supplierTin: 'FR12345678901',
      supplierInvoiceNumber: 'F-1',
      totalAmount: 100,
    };
    findInvoiceService.main.mockImplementation(async () => ({ ...stored }));
    getPartnersService.main.mockResolvedValue([supplier]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: BusinessPartnerPortalGetBusinessPartnersService, useValue: getPartnersService },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService);
  });

  it('declares exactly the invoice fields, SUPPLIER_EXISTS and the supplier-master fields, with unique codes', () => {
    const codes = service.fields().map((f) => f.code);

    expect(codes).toEqual([
      'SUPPLIER_INVOICE_NUMBER',
      'ORIGINAL_SUPPLIER_INVOICE_NUMBER',
      'SUPPLIER_TIN',
      'SUPPLIER_LEGAL_NAME',
      'SUPPLIER_COUNTRY_CODE',
      'LEGAL_ENTITY_TIN',
      'LEGAL_ENTITY_LEGAL_NAME',
      'CURRENCY_CODE',
      'SUBTOTAL',
      'TAX_AMOUNT',
      'TOTAL_AMOUNT',
      'SUPPLIER_EXISTS',
      'SUPPLIER_MASTER_TIN',
      'SUPPLIER_MASTER_EXTERNAL_ID',
      'SUPPLIER_MASTER_NAME',
      'SUPPLIER_MASTER_EMAIL',
    ]);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('types the fields: amounts are NUMBER, the rest TEXT without options', () => {
    expect(field('TOTAL_AMOUNT').valueType).toBe('NUMBER');
    expect(field('SUBTOTAL').valueType).toBe('NUMBER');
    expect(field('SUPPLIER_TIN').valueType).toBe('TEXT');
    expect(field('ORIGINAL_SUPPLIER_INVOICE_NUMBER').valueType).toBe('TEXT');
    expect(field('ORIGINAL_SUPPLIER_INVOICE_NUMBER').options).toBeUndefined();
    expect(field('SUPPLIER_TIN').options).toBeUndefined();
    expect(field('SUPPLIER_EXISTS').valueType).toBe('TEXT');
  });

  it('types SUPPLIER_MASTER_EXTERNAL_ID as REFERENCE, so a rule picks the supplier from the master', async () => {
    const externalId = field('SUPPLIER_MASTER_EXTERNAL_ID');

    expect(externalId.valueType).toBe('REFERENCE');

    const result = await externalId.options!({ search: 'acme', limit: 10 });

    expect(result).toEqual([{ code: 'S-100', label: 'Acme Supplies (S-100)' }]);
    expect(getPartnersService.main.mock.calls[0][0].where.and).toEqual(
      expect.arrayContaining([
        { type: { contains: ['SUPPLIER'] } },
        { externalId: { isNull: false } },
      ]),
    );
  });

  it('reads an invoice field from the PERSISTED invoice through the run options, not from the item', async () => {
    stored.supplierTin = 'ES-B12345678';

    expect(await field('SUPPLIER_TIN').resolve(staleItem(), options)).toBe('ES-B12345678');
    expect(findInvoiceService.main).toHaveBeenCalledWith(INVOICE_ID, expect.anything(), {
      repositoryOptions: options,
    });
  });

  it('reads the original invoice number of a credit note from the persisted invoice, and null when it has none', async () => {
    const original = field('ORIGINAL_SUPPLIER_INVOICE_NUMBER');

    stored.originalSupplierInvoiceNumber = 'F-2026/0007';
    expect(await original.resolve(staleItem(), options)).toBe('F-2026/0007');

    stored.originalSupplierInvoiceNumber = null;
    expect(await original.resolve(staleItem(), options)).toBeNull();
  });

  it('reads NUMBER fields as numbers whatever the stored representation', async () => {
    stored.totalAmount = '100.00';

    expect(await field('TOTAL_AMOUNT').resolve(staleItem(), options)).toBe(100);
  });

  it('reads a null NUMBER as null, not as 0', async () => {
    stored.totalAmount = null;

    expect(await field('TOTAL_AMOUNT').resolve(staleItem(), options)).toBeNull();
  });

  it('SUPPLIER_EXISTS is null without a persisted supplier and true with one', async () => {
    // The engine's EXISTS operator treats `false` as a present fact; only null/undefined/'' are
    // absent. So "no supplier" must resolve to null for EXISTS / NOT_EXISTS to mean what they say.
    const exists = field('SUPPLIER_EXISTS');
    expect(await exists.resolve(staleItem(), options)).toBeNull();

    stored.businessPartnerId = PARTNER_ID;
    expect(await exists.resolve(staleItem(), options)).toBe(true);
  });

  it('supplier master fields come from the partner of the persisted businessPartnerId, and are null without one', async () => {
    const masterTin = field('SUPPLIER_MASTER_TIN');
    const masterName = field('SUPPLIER_MASTER_NAME');
    const masterExternalId = field('SUPPLIER_MASTER_EXTERNAL_ID');
    expect(await masterTin.resolve(staleItem(), options)).toBeNull();
    expect(getPartnersService.main).not.toHaveBeenCalled();

    stored.businessPartnerId = PARTNER_ID;
    expect(await masterTin.resolve(staleItem(), options)).toBe('ES-B12345678');
    expect(await masterName.resolve(staleItem(), options)).toBe('Acme Supplies');
    expect(await masterExternalId.resolve(staleItem(), options)).toBe('S-100');
    expect(getPartnersService.main.mock.calls[0][0].where).toEqual({ id: { eq: PARTNER_ID } });
    expect(getPartnersService.main.mock.calls[0][2]).toEqual({ repositoryOptions: options });
  });

  describe('persisted()', () => {
    it('reads the invoice with its state through the run options', async () => {
      const invoice = await service.persisted(INVOICE_ID, options);

      expect(invoice.id).toBe(INVOICE_ID);
      expect(findInvoiceService.main).toHaveBeenCalledWith(
        INVOICE_ID,
        { relations: { state: true } },
        { repositoryOptions: options },
      );
    });
  });

  describe('persistedSupplier()', () => {
    it('is null without a supplier and the partner with its tenant otherwise', async () => {
      expect(await service.persistedSupplier(INVOICE_ID, options)).toBeNull();

      stored.businessPartnerId = PARTNER_ID;
      expect(await service.persistedSupplier(INVOICE_ID, options)).toBe(supplier);
      expect(getPartnersService.main.mock.calls[0][0].relations).toEqual({ tenant: true });
    });
  });
});
