import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/application/get/business-partner-portal-get-business-partners.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/get/business-partner-portal-get-legal-entities.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from './business-partner-portal-purchase-invoice-master-data-copy.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService', () => {
  const INVOICE_ID = 'invoice-1';
  const tx = { marker: 'RESOLVE_TX' };

  const findInvoiceService = { main: vi.fn() };
  const findDocumentService = { main: vi.fn() };
  const findPartnerService = { main: vi.fn() };
  const getAddressesService = { main: vi.fn() };
  const getPartnersService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const getLegalEntitiesService = { main: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn() };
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

    keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
      key === 'businessPartnerPortal.identification.supplierNameMatch.threshold' ? 0.8 : 0.3,
    );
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

    getAddressesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
        // The real copy: the persisted values below are what it computes from the masters.
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        { provide: BusinessPartnerPortalGetPartnerAddressesService, useValue: getAddressesService },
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
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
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
    it('assigns by tin, copies the billing address of the master and traces the address the invoice had', async () => {
      invoiceWith({ supplierAddressLine1: 'Calle OCR 1', supplierCity: 'Ocrville' });
      getPartnersService.main.mockResolvedValue([partners.S1]);
      getAddressesService.main.mockResolvedValue([
        {
          isPrimary: true,
          addressLine1: 'Calle Mayor 1',
          city: 'Madrid',
          country: { iso3166Alpha2: 'ES' },
        },
      ]);

      await run();

      expect(updates()[0]).toMatchObject({
        supplierAddressLine1: 'Calle Mayor 1',
        supplierCity: 'Madrid',
        supplierCountryCode: 'ES',
      });
      expect(traces()[0].detail.fields).toEqual(
        expect.arrayContaining([
          { name: 'supplierAddressLine1', previous: 'Calle OCR 1', next: 'Calle Mayor 1' },
          { name: 'supplierCity', previous: 'Ocrville', next: 'Madrid' },
        ]),
      );
    });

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
          relations: { tenant: true },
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
        invoiceWith({ supplierTin: 'B70000013', supplierLegalName: null });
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
        relations: { tenant: true },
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
      invoiceWith({ businessPartnerId: 'CUSTOMER_ONLY', supplierLegalName: null });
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

  // The accept-review operation of a doubtful invoice requires an assigned supplier: these are the
  // three outcomes that leave the invoice without one, so no invoice that reaches review through
  // them can be accepted.
  describe('supplier left unassigned', () => {
    it.each([
      [
        'SEVERAL',
        () => {
          invoiceWith({ businessPartnerId: 'CUSTOMER_ONLY', supplierLegalName: null });
          getPartnersService.main.mockResolvedValue([partners.S1, partners.S2]);
        },
        [{ id: INVOICE_ID, businessPartnerId: null }],
      ],
      [
        'NOT_FOUND',
        () => {
          invoiceWith({ businessPartnerId: 'S1', supplierTin: 'B00000000' });
          getPartnersService.main.mockResolvedValue([]);
        },
        [{ id: INVOICE_ID, businessPartnerId: null }],
      ],
      [
        'TIN_MISMATCH',
        () => {
          invoiceWith({ supplierTin: 'Z99999999' });
          findDocumentService.main.mockResolvedValue({
            businessPartnerId: 'S1',
            legalEntityId: 'LE_A',
          });
          getPartnersService.main.mockResolvedValue([]);
        },
        [],
      ],
    ])('%s leaves the invoice without a supplier', async (status, arrange, expectedUpdates) => {
      arrange();

      const outcome = await run('RE_IDENTIFICATION');

      expect(outcome.supplier.status).toBe(status);
      expect(updates()).toEqual(expectedUpdates);
    });
  });

  describe('supplier name tie-break', () => {
    const THRESHOLD_KEY = 'businessPartnerPortal.identification.supplierNameMatch.threshold';
    const MARGIN_KEY = 'businessPartnerPortal.identification.supplierNameMatch.margin';
    const SHARED_TIN = 'B70000039';
    const partnerNamed = (id: string, name: string) => ({
      id,
      tin: SHARED_TIN,
      type: ['SUPPLIER'],
      purchasesFiscalPositionId: null,
      tenant: { name },
    });
    const aparthotel = partnerNamed('APART', 'APARTHOTEL CONVENCION ROBLEDA');
    const corvela = partnerNamed('NOVO', 'CORVELA MADRID CENTER');

    const withCandidates = (...candidates: any[]) => {
      for (const candidate of candidates) partners[candidate.id] = candidate;
      getPartnersService.main.mockResolvedValue(candidates);
    };

    afterEach(() => {
      for (const id of Object.keys(partners)) {
        if (!['S1', 'S2', 'NOTIN', 'CUSTOMER_ONLY'].includes(id)) delete partners[id];
      }
    });

    describe('TIN lookup (case 3)', () => {
      it('assigns the candidate whose name matches the read one and copies its master data', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid Center' });
        withCandidates(aparthotel, corvela);

        const outcome = await run();

        expect(outcome.supplier).toEqual({ status: 'ASSIGNED_BY_TIN', tinMismatch: null });
        expect(updates()[0]).toMatchObject({
          businessPartnerId: 'NOVO',
          supplierLegalName: 'CORVELA MADRID CENTER',
        });
      });

      it('assigns the right candidate among ten', async () => {
        invoiceWith({
          supplierTin: SHARED_TIN,
          supplierLegalName: 'Hotel Corvela Madrid Center, S.L.',
        });
        const others = Array.from({ length: 9 }, (_, index) =>
          partnerNamed(`OTHER${index}`, `Hotel ${['Alfa', 'Beta', 'Gamma'][index % 3]} ${index}`),
        );
        withCandidates(...others.slice(0, 5), corvela, ...others.slice(5));

        const outcome = await run();

        expect(outcome.supplier.status).toBe('ASSIGNED_BY_TIN');
        expect(updates()[0]).toMatchObject({ businessPartnerId: 'NOVO' });
      });

      it('stays SEVERAL when the best score is below the threshold', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'CORVELA BARCELONA' });
        withCandidates(aparthotel, corvela);

        const outcome = await run();

        expect(outcome.supplier.status).toBe('SEVERAL');
        expect(updates()).toEqual([]);
      });

      it('stays SEVERAL when two candidates tie', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid' });
        withCandidates(corvela, partnerNamed('NOVO2', 'CORVELA MADRID NORTE'));

        const outcome = await run();

        expect(outcome.supplier.status).toBe('SEVERAL');
        expect(updates()).toEqual([]);
      });

      it('stays SEVERAL when the lead over the second best is under the margin', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid Center Hotel' });
        withCandidates(
          partnerNamed('A', 'Corvela Madrid Center Hotel'),
          partnerNamed('B', 'Corvela Madrid Barajas Hotel'),
        );

        const outcome = await run();

        expect(outcome.supplier.status).toBe('SEVERAL');
      });

      it('stays SEVERAL when the invoice has no read name', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: null });
        withCandidates(aparthotel, corvela);

        const outcome = await run();

        expect(outcome.supplier.status).toBe('SEVERAL');
        expect(updates()).toEqual([]);
      });

      it('does not read the thresholds when the TIN has a single candidate', async () => {
        invoiceWith({ supplierTin: SHARED_TIN });
        withCandidates(corvela);

        await run();

        expect(keyValueConfig.getKeyValue).not.toHaveBeenCalled();
      });

      it('reads both keys on every identification, so a change applies to the next run', async () => {
        // Score 0.5 for the Corvela: assigned with a threshold of 0.4, not with one of 0.8.
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Sevilla' });
        withCandidates(aparthotel, corvela);
        keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
          key === THRESHOLD_KEY ? 0.4 : 0.3,
        );

        const first = await run();
        keyValueConfig.getKeyValue.mockImplementation(async (key: string) =>
          key === THRESHOLD_KEY ? 0.8 : 0.3,
        );
        const second = await run('RE_IDENTIFICATION');

        expect(first.supplier.status).toBe('ASSIGNED_BY_TIN');
        expect(second.supplier.status).toBe('SEVERAL');
        expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(THRESHOLD_KEY);
        expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(MARGIN_KEY);
        expect(keyValueConfig.getKeyValue).toHaveBeenCalledTimes(4);
      });

      it.each([null, undefined, 'abc', -0.1, 1.1])(
        'fails loudly when a key holds %s instead of a number between 0 and 1',
        async (value) => {
          invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid Center' });
          withCandidates(aparthotel, corvela);
          keyValueConfig.getKeyValue.mockResolvedValue(value);

          await expect(run()).rejects.toThrow(THRESHOLD_KEY);
        },
      );
    });

    describe('trace', () => {
      const tieBreakTraces = () =>
        traces().filter((trace) => trace.eventType === 'SUPPLIER_NAME_TIEBREAK');

      it('writes the candidates with their scores and the winner, in the transaction of the other writes', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid Center' });
        withCandidates(aparthotel, corvela);

        await run();

        expect(tieBreakTraces()).toEqual([
          {
            id: expect.any(String),
            purchaseInvoiceHeaderId: INVOICE_ID,
            eventType: 'SUPPLIER_NAME_TIEBREAK',
            accountId: null,
            detail: {
              readName: 'Corvela Madrid Center',
              candidates: [
                { id: 'APART', name: 'APARTHOTEL CONVENCION ROBLEDA', score: 0 },
                { id: 'NOVO', name: 'CORVELA MADRID CENTER', score: 1 },
              ],
              winnerId: 'NOVO',
            },
          },
        ]);
        expect(committed.filter((write) => write.kind === 'trace').every((w) => w.tx === tx)).toBe(
          true,
        );
        expect(sequence).toEqual(['begin', 'update', 'trace', 'trace', 'commit']);
      });

      it('writes the scores with a null winner when no candidate wins, and nothing else is written', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Hotel Sevilla' });
        withCandidates(aparthotel, corvela);

        const outcome = await run();

        expect(outcome.supplier.status).toBe('SEVERAL');
        expect(updates()).toEqual([]);
        expect(tieBreakTraces()).toHaveLength(1);
        expect(tieBreakTraces()[0].detail).toEqual({
          readName: 'Hotel Sevilla',
          candidates: [
            { id: 'APART', name: 'APARTHOTEL CONVENCION ROBLEDA', score: 0 },
            { id: 'NOVO', name: 'CORVELA MADRID CENTER', score: 0 },
          ],
          winnerId: null,
        });
      });

      it('writes it with a null read name when the invoice has none', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: null });
        withCandidates(aparthotel, corvela);

        await run();

        expect(tieBreakTraces()[0].detail).toMatchObject({ readName: null, winnerId: null });
      });

      it('is written in the PORTAL channel path too', async () => {
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'S1',
          legalEntityId: 'LE_A',
        });
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Hotel Sevilla' });
        withCandidates(aparthotel, corvela);

        await run();

        expect(tieBreakTraces()).toHaveLength(1);
      });

      it('is not written when the CIF has a single candidate or none', async () => {
        invoiceWith({ supplierTin: SHARED_TIN });
        withCandidates(corvela);
        await run();

        getPartnersService.main.mockResolvedValue([]);
        await run();

        expect(tieBreakTraces()).toEqual([]);
      });

      it('never reads the trace to decide: the same inputs give the same decision after a trace exists', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid Center' });
        withCandidates(aparthotel, corvela);

        const first = await run();
        const second = await run('RE_IDENTIFICATION');

        expect(second).toEqual(first);
        expect(tieBreakTraces()).toHaveLength(2);
      });
    });

    describe('PORTAL channel whose supplier contradicts the CIF read (case 1)', () => {
      beforeEach(() => {
        findDocumentService.main.mockResolvedValue({
          businessPartnerId: 'S1',
          legalEntityId: 'LE_A',
        });
      });

      it('assigns the candidate whose name matches and reports no mismatch', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Corvela Madrid Center' });
        withCandidates(aparthotel, corvela);

        const outcome = await run();

        expect(outcome.supplier).toEqual({ status: 'ASSIGNED_BY_TIN', tinMismatch: null });
        expect(updates()[0]).toMatchObject({ businessPartnerId: 'NOVO' });
      });

      it('keeps SEVERAL and the mismatch when there is no clear winner', async () => {
        invoiceWith({ supplierTin: SHARED_TIN, supplierLegalName: 'Hotel Sevilla' });
        withCandidates(aparthotel, corvela);

        const outcome = await run();

        expect(outcome.supplier).toEqual({
          status: 'SEVERAL',
          tinMismatch: { readTin: SHARED_TIN, supplierTin: 'B70000013' },
        });
        expect(updates()).toEqual([]);
      });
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
