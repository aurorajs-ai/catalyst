import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { PgDialect } from 'drizzle-orm/pg-core';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE } from './business-partner-portal-supplier-invoice-number-key.function.js';

describe('BusinessPartnerPortalPurchaseInvoiceDuplicateService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const STORED_STATE_ID = '22222222-2222-4222-8222-222222222222';

  const invoice = {
    id: INVOICE_ID,
    rowId: 42,
    invoiceNumber: '2026/000007',
    supplierInvoiceNumber: ' fa 2026/0042 ',
    supplierTin: 'ES-B12345678',
    legalEntityId: 'LE_A',
    supplierLegalName: 'ACME SL',
    invoiceDate: '2026-09-01',
    totalAmount: 100,
    currencyCode: 'EUR',
    isDuplicateForced: false,
    stateId: STORED_STATE_ID,
  };

  const findInvoiceService = { main: vi.fn() };
  const db = { $count: vi.fn() };

  let service: BusinessPartnerPortalPurchaseInvoiceDuplicateService;

  /** What the count was asked, rendered the way Postgres receives it. */
  const countedQuery = () =>
    new PgDialect().sqlToQuery(
      db.$count.mock.calls[0][1] as Parameters<PgDialect['sqlToQuery']>[0],
    );

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue(invoice);
    db.$count.mockResolvedValue(1);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceDuplicateService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceDuplicateService);
  });

  it('sets DUPLICATED when another invoice shares tin and number', async () => {
    expect(await service.main(INVOICE_ID)).toEqual({ set: ['DUPLICATED'], clear: [] });
  });

  it('decides with a COUNT over the invoice table, never with a paginable read', async () => {
    await service.main(INVOICE_ID);

    expect(db.$count).toHaveBeenCalledTimes(1);
    expect(db.$count.mock.calls[0][0]).toBe(businessPartnerPortalPurchaseInvoiceHeaderTable);
    expect(findInvoiceService.main).toHaveBeenCalledTimes(1);
  });

  it('clears DUPLICATED when no other invoice shares tin and number', async () => {
    db.$count.mockResolvedValue(0);

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['DUPLICATED'] });
  });

  it('counts with the normalized number and the tin keys, only among invoices received before this one', async () => {
    await service.main(INVOICE_ID);

    const { sql: text, params } = countedQuery();

    // Number: upper-cased and without whitespace, compared against the same normalization in SQL.
    expect(params).toContain('FA2026/0042');
    expect(params).toContain(BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE);
    expect(text).toMatch(
      /regexp_replace\(upper\("[a-z_]+"\."supplier_invoice_number"\), \$\d+, '', 'g'\) = \$\d+/,
    );
    // Tin: the keys of businessPartnerPortalTinKeys, matched against the stored tin's own keys.
    expect(params).toEqual(expect.arrayContaining(['ESB12345678', 'B12345678']));
    expect(text).toMatch(
      /regexp_replace\(upper\("[a-z_]+"\."supplier_tin"\), '\[\^A-Z0-9\]', '', 'g'\)/,
    );
    // Prefix-less branch: a stored tin with a two-letter country prefix matches once the prefix is cut.
    expect(text).toMatch(/ ~ '\^\[A-Z\]\{2\}' and substr\(regexp_replace\(.+?, 3\) in \(/);
    // Ordering: only an invoice received BEFORE this one counts, so the original is never flagged
    // because of a later copy. The bound value is this invoice's rowId.
    const ordering = text.match(/\."row_id" < \$(\d+)/);
    expect(ordering).not.toBeNull();
    expect(params[Number(ordering![1]) - 1]).toBe(42);
  });

  it('checks an invoice whatever its state: the check no longer reads it', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, stateId: 'ANOTHER_STATE' });

    expect(await service.main(INVOICE_ID)).toEqual({ set: ['DUPLICATED'], clear: [] });
  });

  it('clears DUPLICATED once a user forced the invoice, without counting', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, isDuplicateForced: true });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['DUPLICATED'] });
    expect(db.$count).not.toHaveBeenCalled();
  });

  it.each([
    ['no tin', { supplierTin: null }],
    ['a tin without any alphanumeric character', { supplierTin: ' -.- ' }],
    ['no supplier number', { supplierInvoiceNumber: null }],
    ['a supplier number that is only whitespace', { supplierInvoiceNumber: ' \t ' }],
  ])('clears DUPLICATED with %s, without counting', async (_label, override) => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, ...override });

    expect(await service.main(INVOICE_ID)).toEqual({ set: [], clear: ['DUPLICATED'] });
    expect(db.$count).not.toHaveBeenCalled();
  });
});
