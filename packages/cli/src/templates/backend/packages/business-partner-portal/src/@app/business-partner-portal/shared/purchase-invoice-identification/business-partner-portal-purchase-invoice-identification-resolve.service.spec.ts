import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/application/get/business-partner-portal-get-business-partners.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/get/business-partner-portal-get-legal-entities.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from './business-partner-portal-purchase-invoice-master-data-copy.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService', () => {
  const INVOICE_ID = 'invoice-1';
  const tx = { marker: 'RESOLVE_TX' };

  const findInvoiceService = { main: vi.fn() };
  const findDocumentService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const getPartnersService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const getLegalEntitiesService = { main: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const db = { transaction: vi.fn() };

  let committed: Array<{ kind: 'update' | 'trace'; payload: any; tx: unknown }>;
  let sequence: string[];
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService;

  const partners: Record<string, any> = {
    S1: {
      id: 'S1',
      tin: 'B70000013',
      type: ['SUPPLIER'],
      purchasesFiscalPositionId: 'FP1',
      tenant: { name: 'Acme SL' },
    },
    S2: {
      id: 'S2',
      tin: 'ES-B70000013',
      type: ['SUPPLIER'],
      purchasesFiscalPositionId: null,
      tenant: { name: 'Acme 2 SL' },
    },
    NOTIN: {
      id: 'NOTIN',
      tin: null,
      type: ['SUPPLIER'],
      purchasesFiscalPositionId: null,
      tenant: { name: 'No Tin SL' },
    },
    CUSTOMER_ONLY: {
      id: 'CUSTOMER_ONLY',
      tin: 'C55555555',
      type: ['CUSTOMER'],
      purchasesFiscalPositionId: null,
      tenant: { name: 'Buyer SL' },
    },
  };
  const legalEntities: Record<string, any> = {
    LE_A: { id: 'LE_A', name: 'ACME Norte', legalName: 'ACME Norte SA', tin: 'A11111111' },
    LE_B: { id: 'LE_B', name: 'ACME Sur', legalName: null, tin: 'A22222222' },
  };

  const baseInvoice = {
    id: INVOICE_ID,
    businessPartnerId: null,
    legalEntityId: 'LE_A',
    fiscalPositionId: null,
    supplierLegalName: 'ACME read',
    supplierTin: 'B70000013',
    legalEntityLegalName: 'ENTITY read',
    legalEntityTin: 'A11111111',
  };

  const invoiceWith = (overrides: object) =>
    findInvoiceService.main.mockResolvedValue({ ...baseInvoice, ...overrides });
  const run = (origin: 'IDENTIFICATION' | 'RE_IDENTIFICATION' = 'IDENTIFICATION') =>
    service.main({ invoiceId: INVOICE_ID, origin });
  const updates = () =>
    committed.filter((write) => write.kind === 'update').map((write) => write.payload);
  const traces = () =>
    committed.filter((write) => write.kind === 'trace').map((write) => write.payload);

  beforeEach(async () => {
    vi.clearAllMocks();
    committed = [];
    sequence = [];

    findDocumentService.main.mockResolvedValue({ businessPartnerId: null, legalEntityId: 'LE_A' });
    findPartnerService.main.mockImplementation(async (id: string) => partners[id]);
    getPartnersService.main.mockResolvedValue([partners.S1]);
    findLegalEntityService.main.mockImplementation(async (id: string) => legalEntities[id]);
    getLegalEntitiesService.main.mockResolvedValue(Object.values(legalEntities));
    invoiceWith({});

    // Writes become visible only when the transaction callback resolves: a rejection is a rollback.
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      const pending: typeof committed = [];
      sequence.push('begin');
      updateInvoiceService.main.mockImplementation(async (payload: any, _c: unknown, meta: any) => {
        sequence.push('update');
        pending.push({ kind: 'update', payload, tx: meta?.repositoryOptions?.transaction });
      });
      createTraceService.main.mockImplementation(async (payload: any, meta: any) => {
        sequence.push('trace');
        pending.push({ kind: 'trace', payload, tx: meta?.repositoryOptions?.transaction });
      });
      const result = await callback(tx);
      committed.push(...pending);
      sequence.push('commit');
      return result;
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
        // The real copy: the persisted values below are what it computes from the masters.
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalFindSupplierDocumentService,
          useValue: findDocumentService,
        },
        {
          provide: BusinessPartnerPortalFindBusinessPartnerByIdService,
          useValue: findPartnerService,
        },
        { provide: BusinessPartnerPortalGetBusinessPartnersService, useValue: getPartnersService },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
        {
          provide: BusinessPartnerPortalGetLegalEntitiesService,
          useValue: getLegalEntitiesService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoiceService,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService);
  });

  it('has no OCR provider among its dependencies: re-running never repeats the OCR', () => {
    const dependencies: unknown[] = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
    );

    expect(dependencies.length).toBeGreaterThan(0);
    expect(dependencies).not.toContain(BusinessPartnerPortalInvoiceOcrService);
  });

  describe('supplier', () => {
    describe('PORTAL channel', () => {
      beforeEach(() => {
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'S1',
          legalEntityId: 'LE_A',
        });
      });

      it('searches the suppliers by the CIF read when it contradicts the channel supplier, with the same query as the non-portal path', async () => {
        invoiceWith({ supplierTin: 'Z99999999' });
        getPartnersService.main.mockResolvedValue([]);

        await run();

        expect(getPartnersService.main).toHaveBeenCalledWith({
          where: {
            and: [{ tinKeys: { overlap: ['Z99999999'] } }, { type: { contains: ['SUPPLIER'] } }],
          },
        });
      });

      it('assigns the only supplier that matches the CIF read and copies its master data, instead of the channel one', async () => {
        invoiceWith({ supplierTin: 'ES-B70000013' });
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'NOTIN',
          legalEntityId: 'LE_A',
        });
        partners.NOTIN.tin = 'Q11111111';
        getPartnersService.main.mockResolvedValue([partners.S1]);

        const outcome = await run();

        partners.NOTIN.tin = null;
        expect(outcome.supplier).toEqual({ status: 'ASSIGNED_BY_TIN', tinMismatch: null });
        expect(updates()[0]).toMatchObject({
          businessPartnerId: 'S1',
          supplierLegalName: 'Acme SL',
          supplierTin: 'B70000013',
        });
        expect(traces()[0]).toMatchObject({
          eventType: 'SUPPLIER_DATA_COPIED',
          detail: { origin: 'IDENTIFICATION', businessPartnerId: 'S1' },
        });
      });

      it('keeps the mismatch, assigns nothing and copies nothing when no supplier matches the CIF read', async () => {
        invoiceWith({ supplierTin: 'Z99999999' });
        getPartnersService.main.mockResolvedValue([]);

        const outcome = await run();

        expect(outcome.supplier).toEqual({
          status: 'TIN_MISMATCH',
          tinMismatch: { readTin: 'Z99999999', supplierTin: 'B70000013' },
        });
        expect(updates()).toEqual([]);
        expect(traces()).toEqual([]);
      });

      it('keeps the mismatch and reports SEVERAL when several suppliers match the CIF read: none is assigned', async () => {
        invoiceWith({ supplierTin: 'B70000013' });
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'NOTIN',
          legalEntityId: 'LE_A',
        });
        partners.NOTIN.tin = 'Q11111111';
        getPartnersService.main.mockResolvedValue([partners.S1, partners.S2]);

        const outcome = await run();

        partners.NOTIN.tin = null;
        expect(outcome.supplier).toEqual({
          status: 'SEVERAL',
          tinMismatch: { readTin: 'B70000013', supplierTin: 'Q11111111' },
        });
        expect(updates()).toEqual([]);
      });

      it('gives the same mismatch and writes nothing when the same invoice is identified again', async () => {
        invoiceWith({ supplierTin: 'Z99999999' });
        getPartnersService.main.mockResolvedValue([]);

        const first = await run();
        const second = await run('RE_IDENTIFICATION');

        expect(second).toEqual(first);
        expect(committed).toEqual([]);
        expect(updateInvoiceService.main).not.toHaveBeenCalled();
        expect(createTraceService.main).not.toHaveBeenCalled();
      });

      it('does not search when nothing contradicts the channel supplier', async () => {
        invoiceWith({ supplierTin: 'B70000013' });

        await run();

        expect(getPartnersService.main).not.toHaveBeenCalled();
      });

      it('assigns the channel supplier and reports no mismatch when it has no tin in the master: nothing contradicts the CIF read', async () => {
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'NOTIN',
          legalEntityId: 'LE_A',
        });
        invoiceWith({ supplierTin: 'B70000013' });

        const outcome = await run();

        expect(outcome.supplier).toEqual({ status: 'ASSIGNED_BY_CHANNEL', tinMismatch: null });
        expect(updates()[0].businessPartnerId).toBe('NOTIN');
      });

      it('reports no mismatch when the read CIF is missing', async () => {
        invoiceWith({ supplierTin: null });

        expect((await run()).supplier.tinMismatch).toBeNull();
      });

      it('reports no mismatch when the read CIF matches through its prefix-less key', async () => {
        invoiceWith({ supplierTin: 'ESB70000013' });

        const outcome = await run();

        expect(outcome.supplier.status).toBe('ASSIGNED_BY_CHANNEL');
        expect(outcome.supplier.tinMismatch).toBeNull();
      });

      it('assigns the channel supplier even when it is not of type SUPPLIER', async () => {
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'CUSTOMER_ONLY',
          legalEntityId: 'LE_A',
        });
        invoiceWith({ supplierTin: 'C55555555' });

        const outcome = await run();

        expect(outcome.supplier.status).toBe('ASSIGNED_BY_CHANNEL');
        expect(updates()[0].businessPartnerId).toBe('CUSTOMER_ONLY');
      });
    });

    it('keeps the assigned supplier without a copy when the CIF matches its tin', async () => {
      invoiceWith({ businessPartnerId: 'S1', supplierTin: 'ES-B70000013' });

      const outcome = await run();

      expect(outcome.supplier).toEqual({ status: 'KEPT', tinMismatch: null });
      expect(committed).toEqual([]);
    });

    it('keeps an assigned supplier whose master tin is NULL: a PORTAL re-evaluation never reports NOT_FOUND', async () => {
      invoiceWith({ businessPartnerId: 'NOTIN', supplierTin: 'B70000013' });

      const outcome = await run('RE_IDENTIFICATION');

      expect(outcome.supplier.status).toBe('KEPT');
      expect(getPartnersService.main).not.toHaveBeenCalled();
      expect(committed).toEqual([]);
    });

    it('searches by the stored keys of the invoice CIF among the SUPPLIER partners and assigns the only candidate', async () => {
      getPartnersService.main.mockResolvedValue([partners.S1]);

      const outcome = await run();

      expect(getPartnersService.main).toHaveBeenCalledTimes(1);
      expect(getPartnersService.main).toHaveBeenCalledWith({
        where: {
          and: [{ tinKeys: { overlap: ['B70000013'] } }, { type: { contains: ['SUPPLIER'] } }],
        },
      });
      expect(outcome.supplier).toEqual({ status: 'ASSIGNED_BY_TIN', tinMismatch: null });
      expect(updates()[0]).toMatchObject({ businessPartnerId: 'S1', supplierLegalName: 'Acme SL' });
    });

    it('sends every key of the CIF, prefix included, to the overlap', async () => {
      invoiceWith({ supplierTin: 'es-b700 000.13' });
      getPartnersService.main.mockResolvedValue([partners.S2]);

      const outcome = await run();

      expect(getPartnersService.main.mock.calls[0][0].where.and[0]).toEqual({
        tinKeys: { overlap: ['ESB70000013', 'B70000013'] },
      });
      expect(outcome.supplier.status).toBe('ASSIGNED_BY_TIN');
      expect(updates()[0].businessPartnerId).toBe('S2');
    });

    it('uses the result of the query as the candidate set: no second filter in memory', async () => {
      invoiceWith({ supplierTin: 'Z99999999' });
      getPartnersService.main.mockResolvedValue([partners.S1]);

      const outcome = await run();

      expect(outcome.supplier.status).toBe('ASSIGNED_BY_TIN');
      expect(updates()[0].businessPartnerId).toBe('S1');
    });

    it('does not filter on `tin`: the previous null check is gone', async () => {
      getPartnersService.main.mockResolvedValue([partners.S1]);

      await run();

      expect(JSON.stringify(getPartnersService.main.mock.calls[0][0])).not.toContain('"tin"');
    });

    it('assigns none and reports SEVERAL when two candidates share the CIF', async () => {
      invoiceWith({ businessPartnerId: 'CUSTOMER_ONLY' });
      getPartnersService.main.mockResolvedValue([partners.S1, partners.S2]);

      const outcome = await run();

      expect(outcome.supplier.status).toBe('SEVERAL');
      expect(updates()[0]).toEqual({ id: INVOICE_ID, businessPartnerId: null });
    });

    it('reports NOT_FOUND and leaves the id NULL when the query finds no candidate', async () => {
      getPartnersService.main.mockResolvedValue([]);

      const outcome = await run();

      expect(outcome.supplier.status).toBe('NOT_FOUND');
      expect(outcome.supplier.tinMismatch).toBeNull();
      expect(updates()).toEqual([]);
    });

    it('clears a previously assigned supplier whose CIF no longer matches anything', async () => {
      invoiceWith({ businessPartnerId: 'S1', supplierTin: 'B00000000' });
      getPartnersService.main.mockResolvedValue([]);

      const outcome = await run('RE_IDENTIFICATION');

      expect(outcome.supplier.status).toBe('NOT_FOUND');
      expect(updates()[0]).toEqual({ id: INVOICE_ID, businessPartnerId: null });
    });

    it('reports NOT_FOUND without searching when the invoice carries no CIF', async () => {
      invoiceWith({ supplierTin: null });

      const outcome = await run();

      expect(outcome.supplier.status).toBe('NOT_FOUND');
      expect(getPartnersService.main).not.toHaveBeenCalled();
    });
  });

  describe('legal entity', () => {
    beforeEach(() => {
      invoiceWith({ businessPartnerId: 'S1' });
    });

    it('keeps the assigned legal entity without a copy when the customer CIF matches', async () => {
      const outcome = await run();

      expect(outcome.legalEntity).toEqual({ status: 'KEPT', readTin: null });
      expect(outcome.legalEntityId).toBe('LE_A');
      expect(committed).toEqual([]);
    });

    it('lets a unique customer CIF match override the channel legal entity and copies it', async () => {
      invoiceWith({ businessPartnerId: 'S1', legalEntityTin: 'A22222222' });

      const outcome = await run();

      expect(outcome.legalEntity.status).toBe('ASSIGNED_BY_TIN');
      expect(outcome.legalEntityId).toBe('LE_B');
      expect(updates()[0]).toEqual({
        id: INVOICE_ID,
        legalEntityId: 'LE_B',
        legalEntityLegalName: 'ACME Sur',
        legalEntityTin: 'A22222222',
      });
    });

    it.each([
      ['no legal entity matches', 'Q00000000', [legalEntities.LE_A, legalEntities.LE_B]],
      [
        'several legal entities match',
        'A22222222',
        [legalEntities.LE_B, { ...legalEntities.LE_A, tin: 'A-22222222' }],
      ],
    ])(
      'keeps the assigned one, copies nothing and reports the CIF read when %s',
      async (_name, readTin, all) => {
        invoiceWith({ businessPartnerId: 'S1', legalEntityTin: readTin });
        getLegalEntitiesService.main.mockResolvedValue(all);

        const outcome = await run();

        expect(outcome.legalEntity).toEqual({ status: 'WITHOUT_LEGAL_ENTITY', readTin });
        expect(outcome.legalEntityId).toBe('LE_A');
        expect(committed).toEqual([]);
      },
    );

    it('gives the same outcome and writes nothing when that invoice is identified again', async () => {
      invoiceWith({ businessPartnerId: 'S1', legalEntityTin: 'Q00000000' });

      const first = await run();
      const second = await run('RE_IDENTIFICATION');

      expect(second).toEqual(first);
      expect(committed).toEqual([]);
    });

    it('treats a missing customer CIF like one without a legal entity: keeps the assigned one and copies nothing', async () => {
      invoiceWith({ businessPartnerId: 'S1', legalEntityTin: null });

      const outcome = await run();

      expect(outcome.legalEntity).toEqual({ status: 'WITHOUT_LEGAL_ENTITY', readTin: null });
      expect(outcome.legalEntityId).toBe('LE_A');
      expect(committed).toEqual([]);
    });

    it('copies nothing when no legal entity is assigned and none matches', async () => {
      invoiceWith({ businessPartnerId: 'S1', legalEntityId: null, legalEntityTin: 'Q00000000' });

      const outcome = await run();

      expect(outcome.legalEntity).toEqual({ status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' });
      expect(outcome.legalEntityId).toBeNull();
      expect(committed).toEqual([]);
    });
  });

  describe('freeze after the assignment', () => {
    it('does not rewrite the invoice when the master changes later: a kept supplier is never copied again', async () => {
      findDocumentService.main.mockResolvedValue({
        businessPartnerId: 'S1',
        legalEntityId: 'LE_A',
      });
      invoiceWith({ supplierTin: 'B70000013' });

      await run();

      expect(updates()[0]).toMatchObject({
        supplierLegalName: 'Acme SL',
        supplierTin: 'B70000013',
      });
      const copied = updates()[0];

      // The master changes after the copy: another tenant name and the tin written with a prefix.
      // A private copy of the partner: the shared fixture is never mutated.
      const changedPartner = {
        ...partners.S1,
        tin: 'ES-B70000013',
        tenant: { name: 'Renamed SL' },
      };
      findPartnerService.main.mockImplementation(async (id: string) =>
        id === 'S1' ? changedPartner : partners[id],
      );
      committed = [];
      invoiceWith({
        businessPartnerId: 'S1',
        supplierLegalName: copied.supplierLegalName,
        supplierTin: copied.supplierTin,
        fiscalPositionId: copied.fiscalPositionId,
      });

      const outcome = await run('RE_IDENTIFICATION');

      expect(outcome.supplier.status).toBe('KEPT');
      expect(updateInvoiceService.main).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(committed)).not.toContain('Renamed SL');
      expect(committed).toEqual([]);
    });
  });

  describe('persistence', () => {
    it('writes the header update and the copy trace lines in one transaction with the transaction in the repository options', async () => {
      findDocumentService.main.mockResolvedValue({
        businessPartnerId: 'S1',
        legalEntityId: 'LE_A',
      });
      invoiceWith({ legalEntityTin: 'A22222222' });

      await run();

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(sequence).toEqual(['begin', 'update', 'trace', 'trace', 'commit']);
      expect(committed.every((write) => write.tx === tx)).toBe(true);
      expect(traces().map((trace) => trace.eventType)).toEqual([
        'SUPPLIER_DATA_COPIED',
        'LEGAL_ENTITY_DATA_COPIED',
      ]);
      expect(traces()[0]).toMatchObject({
        purchaseInvoiceHeaderId: INVOICE_ID,
        accountId: null,
        detail: { origin: 'IDENTIFICATION', businessPartnerId: 'S1' },
      });
    });

    it('records the origin it was called with', async () => {
      findDocumentService.main.mockResolvedValue({
        businessPartnerId: 'S1',
        legalEntityId: 'LE_A',
      });

      await run('RE_IDENTIFICATION');

      expect(traces()[0].detail.origin).toBe('RE_IDENTIFICATION');
    });

    it('persists nothing when a trace write rejects', async () => {
      findDocumentService.main.mockResolvedValue({
        businessPartnerId: 'S1',
        legalEntityId: 'LE_A',
      });
      const failing = Object.assign(new Error('trace write failed'), {});
      db.transaction.mockImplementationOnce(async (callback: (t: unknown) => Promise<unknown>) => {
        const pending: typeof committed = [];
        updateInvoiceService.main.mockImplementation(async (payload: any) => {
          pending.push({ kind: 'update', payload, tx });
        });
        createTraceService.main.mockRejectedValue(failing);
        const result = await callback(tx);
        committed.push(...pending);
        return result;
      });

      await expect(run()).rejects.toThrow('trace write failed');

      expect(committed).toEqual([]);
    });
  });
});
