import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome } from './business-partner-portal-purchase-invoice-identification.types.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService', () => {
  const INVOICE_ID = 'invoice-1';
  const tx = { marker: 'VERDICT_TX' };
  const IDENTIFICATION_ISSUES = [
    'SUPPLIER_TIN_MISMATCH',
    'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
    'SEVERAL_SUPPLIERS',
    'WITHOUT_SUPPLIER',
  ];

  const createTraceService = { main: vi.fn() };
  const db = { transaction: vi.fn() };

  let committedTraces: any[];
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService;

  const outcome = (
    overrides: {
      supplier?: Partial<BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['supplier']>;
      legalEntity?: Partial<
        BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['legalEntity']
      >;
    } = {},
  ): BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome => ({
    invoiceId: INVOICE_ID,
    legalEntityId: 'LE_A',
    supplier: { status: 'ASSIGNED_BY_TIN', tinMismatch: null, ...overrides.supplier },
    legalEntity: { status: 'KEPT', readTin: null, ...overrides.legalEntity },
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    committedTraces = [];
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      const pending: any[] = [];
      createTraceService.main.mockImplementation(async (payload: any, meta: any) => {
        pending.push({ ...payload, tx: meta?.repositoryOptions?.transaction });
      });
      const result = await callback(tx);
      committedTraces.push(...pending);
      return result;
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService);
  });

  it('has no OCR provider among its dependencies: re-running never repeats the OCR', () => {
    const dependencies: unknown[] = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    );

    expect(dependencies.length).toBeGreaterThan(0);
    expect(dependencies).not.toContain(BusinessPartnerPortalInvoiceOcrService);
  });

  it('owns the four identification issues: each one is either set or cleared on every run', async () => {
    const change = await service.main(outcome());

    expect([...change.set, ...change.clear].sort()).toEqual([...IDENTIFICATION_ISSUES].sort());
  });

  it('sets nothing for a fully identified invoice and clears the four issues', async () => {
    const change = await service.main(outcome());

    expect(change.set).toEqual([]);
    expect(change.clear.sort()).toEqual([...IDENTIFICATION_ISSUES].sort());
    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  it('sets WITHOUT_SUPPLIER when no supplier matches', async () => {
    const change = await service.main(outcome({ supplier: { status: 'NOT_FOUND' } }));

    expect(change.set).toEqual(['WITHOUT_SUPPLIER']);
    expect(change.clear).not.toContain('WITHOUT_SUPPLIER');
  });

  it('sets SEVERAL_SUPPLIERS when several suppliers match', async () => {
    const change = await service.main(outcome({ supplier: { status: 'SEVERAL' } }));

    expect(change.set).toEqual(['SEVERAL_SUPPLIERS']);
  });

  it('sets SUPPLIER_TIN_MISMATCH, and not WITHOUT_SUPPLIER, when the CIF read does not match the PORTAL channel supplier', async () => {
    const change = await service.main(
      outcome({
        supplier: {
          status: 'TIN_MISMATCH',
          tinMismatch: { readTin: 'Z99999999', supplierTin: 'B83910570' },
        },
      }),
    );

    expect(change.set).toEqual(['SUPPLIER_TIN_MISMATCH']);
  });

  it('sets SUPPLIER_TIN_MISMATCH and SEVERAL_SUPPLIERS together when several suppliers match the CIF read of a PORTAL invoice, and never WITHOUT_SUPPLIER', async () => {
    const change = await service.main(
      outcome({
        supplier: {
          status: 'SEVERAL',
          tinMismatch: { readTin: 'B83910570', supplierTin: 'Q11111111' },
        },
      }),
    );

    expect(change.set.sort()).toEqual(['SEVERAL_SUPPLIERS', 'SUPPLIER_TIN_MISMATCH']);
    expect(change.clear).toContain('WITHOUT_SUPPLIER');
  });

  it('sets CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY when the customer CIF matches no legal entity or is missing', async () => {
    const change = await service.main(
      outcome({ legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: null } }),
    );

    expect(change.set).toEqual(['CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY']);
  });

  it('sets WITHOUT_SUPPLIER and CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY together', async () => {
    const change = await service.main(
      outcome({
        supplier: { status: 'NOT_FOUND' },
        legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' },
      }),
    );

    expect(change.set.sort()).toEqual(['CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY', 'WITHOUT_SUPPLIER']);
  });

  it('sets none for a supplier assigned by a rule', async () => {
    const change = await service.main(
      outcome({ supplier: { status: 'ASSIGNED_BY_RULE', tinMismatch: null } }),
    );

    expect(change.set).toEqual([]);
  });

  it('keeps writing the two record traces with the CIFs read, in one transaction', async () => {
    await service.main(
      outcome({
        supplier: {
          status: 'TIN_MISMATCH',
          tinMismatch: { readTin: 'Z99999999', supplierTin: 'B83910570' },
        },
        legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' },
      }),
    );

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(committedTraces).toEqual([
      {
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
        accountId: null,
        detail: { readTin: 'Q00000000' },
        tx,
      },
      {
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'SUPPLIER_TIN_MISMATCH',
        accountId: null,
        detail: { readTin: 'Z99999999', supplierTin: 'B83910570' },
        tx,
      },
    ]);
  });
});
