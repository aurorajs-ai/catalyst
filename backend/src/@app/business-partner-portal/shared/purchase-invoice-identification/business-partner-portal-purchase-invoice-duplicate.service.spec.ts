import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import { PgDialect } from 'drizzle-orm/pg-core';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE } from './business-partner-portal-supplier-invoice-number-key.function.js';

describe('BusinessPartnerPortalPurchaseInvoiceDuplicateService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const EXTRACTED_STATE_ID = '22222222-2222-4222-8222-222222222222';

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
    stateId: EXTRACTED_STATE_ID,
  };

  const findInvoiceService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const noticeService = { notify: vi.fn() };
  const db = { $count: vi.fn() };
  const sequence: string[] = [];

  let service: BusinessPartnerPortalPurchaseInvoiceDuplicateService;

  /** What the count was asked, rendered the way Postgres receives it. */
  const countedQuery = () =>
    new PgDialect().sqlToQuery(
      db.$count.mock.calls[0][1] as Parameters<PgDialect['sqlToQuery']>[0],
    );

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence.length = 0;
    findInvoiceService.main.mockResolvedValue(invoice);
    stateReader.findStateByCode.mockResolvedValue({ id: EXTRACTED_STATE_ID, code: 'EXTRACTED' });
    db.$count.mockResolvedValue(1);
    stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
      sequence.push(`move:${code}`);
    });
    noticeService.notify.mockImplementation(async ({ noticeType }: { noticeType: string }) => {
      sequence.push(`notice:${noticeType}`);
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceDuplicateService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceDuplicateService);
  });

  it('moves the invoice to DUPLICATE and notifies DUPLICATE_INVOICE after the move when another invoice shares tin and number', async () => {
    await service.main(INVOICE_ID);

    expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'DUPLICATE');
    expect(noticeService.notify).toHaveBeenCalledWith({
      legalEntityId: 'LE_A',
      noticeType: 'DUPLICATE_INVOICE',
      invoice: {
        invoiceNumber: '2026/000007',
        supplierLegalName: 'ACME SL',
        supplierTin: 'ES-B12345678',
        invoiceDate: '2026-09-01',
        totalAmount: 100,
        currencyCode: 'EUR',
      },
    });
    expect(sequence).toEqual(['move:DUPLICATE', 'notice:DUPLICATE_INVOICE']);
  });

  it('decides with a COUNT over the invoice table, never with a paginable read', async () => {
    await service.main(INVOICE_ID);

    expect(db.$count).toHaveBeenCalledTimes(1);
    expect(db.$count.mock.calls[0][0]).toBe(businessPartnerPortalPurchaseInvoiceHeaderTable);
    expect(findInvoiceService.main).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no other invoice shares tin and number', async () => {
    db.$count.mockResolvedValue(0);

    await service.main(INVOICE_ID);

    expect(stateMover.moveTo).not.toHaveBeenCalled();
    expect(noticeService.notify).not.toHaveBeenCalled();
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

  it('notifies nothing but still moves when the invoice has no legal entity', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, legalEntityId: null });

    await service.main(INVOICE_ID);

    expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'DUPLICATE');
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('skips the check once a user forced the invoice', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, isDuplicateForced: true });

    await service.main(INVOICE_ID);

    expect(db.$count).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it.each([
    ['no tin', { supplierTin: null }],
    ['a tin without any alphanumeric character', { supplierTin: ' -.- ' }],
    ['no supplier number', { supplierInvoiceNumber: null }],
    ['a supplier number that is only whitespace', { supplierInvoiceNumber: ' \t ' }],
  ])('skips the check with %s', async (_label, override) => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, ...override });

    await service.main(INVOICE_ID);

    expect(db.$count).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('skips the check when the verdict already moved the invoice out of EXTRACTED', async () => {
    findInvoiceService.main.mockResolvedValue({ ...invoice, stateId: 'ANOTHER_STATE' });

    await service.main(INVOICE_ID);

    expect(stateReader.findStateByCode).toHaveBeenCalledWith(
      'BusinessPartnerPortalPurchaseInvoiceHeader',
      'EXTRACTED',
    );
    expect(db.$count).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });
});
