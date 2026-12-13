import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineActionContext,
  type AutomationRulesEngineEntityDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService } from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
  BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration,
} from './business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.js';

type Item = {
  id: string;
  stateId: string;
  businessPartnerId?: string | null;
  legalEntityId?: string | null;
};

describe('BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration', () => {
  const INVOICE_ID = 'invoice-1';
  const PARTNER_ID = 'partner-1';
  const options = { transaction: { tag: 'savepoint' } } as unknown as RepositoryOptions;

  const registrar = { registerEntity: vi.fn(), registerOperator: vi.fn() };
  const findInvoiceService = { main: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const getPartnersService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const copyService = { supplier: vi.fn() };
  let registration: BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration;
  let fieldsService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService;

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

  const declared = async (): Promise<AutomationRulesEngineEntityDeclaration<Item>> => {
    await registration.onApplicationBootstrap();
    return registrar.registerEntity.mock.calls[0][0];
  };
  const field = async (code: string) => {
    const found = (await declared()).fields.find((f) => f.code === code);
    if (!found) throw new Error(`field ${code} is not declared`);
    return found;
  };
  const action = async (code: string) => {
    const found = (await declared()).actions.find((a) => a.code === code);
    if (!found) throw new Error(`action ${code} is not declared`);
    return found;
  };
  const context = (
    parameters: Record<string, unknown> = {},
  ): AutomationRulesEngineActionContext<Item> => ({
    entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
    item: staleItem(),
    parameters,
    options,
    facts: { get: vi.fn() },
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    registrar.registerEntity.mockResolvedValue(undefined);
    stored = {
      id: INVOICE_ID,
      stateId: 'state-extracted',
      state: { code: 'EXTRACTED' },
      businessPartnerId: null,
      supplierTin: 'FR12345678901',
      supplierLegalName: 'Read by the OCR',
      supplierInvoiceNumber: 'F-1',
      totalAmount: 100,
    };
    findInvoiceService.main.mockImplementation(async () => ({ ...stored }));
    updateInvoiceService.main.mockImplementation(async (payload: Record<string, unknown>) => {
      Object.assign(stored, payload);
    });
    getPartnersService.main.mockResolvedValue([supplier]);
    copyService.supplier.mockResolvedValue({
      changes: { supplierTin: 'ES-B12345678', supplierLegalName: 'Acme Supplies' },
      trace: { id: 'trace-1', eventType: 'SUPPLIER_DATA_COPIED' },
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration,
        // The real shared fields: the entity offers exactly them.
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
        { provide: AUTOMATION_RULES_ENGINE_REGISTRAR, useValue: registrar },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoiceService,
        },
        { provide: BusinessPartnerPortalGetBusinessPartnersService, useValue: getPartnersService },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
          useValue: copyService,
        },
      ],
    }).compile();

    registration = moduleRef.get(
      BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration,
    );
    fieldsService = moduleRef.get(
      BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
    );
  });

  describe('entity and vocabulary', () => {
    it('registers the identification entity type ONCE at bootstrap, through the registrar token', async () => {
      await registration.onApplicationBootstrap();

      expect(registrar.registerEntity).toHaveBeenCalledTimes(1);
      expect(registrar.registerEntity.mock.calls[0][0]).toMatchObject({
        entityType: 'BusinessPartnerPortalPurchaseInvoiceSupplierIdentification',
      });
    });

    it('never shares the entity type of the invoice state machine', async () => {
      const { entityType } = await declared();

      expect(entityType).toBe(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
      );
      expect(entityType).not.toBe(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE);
    });

    it('binds no state machine, so MOVE_TO_STATE is not offered', async () => {
      expect((await declared()).stateMachines).toBeUndefined();
    });

    it('declares exactly ASSOCIATE_TO_SUPPLIER', async () => {
      expect((await declared()).actions.map((a) => a.code)).toEqual(['ASSOCIATE_TO_SUPPLIER']);
    });

    it('offers exactly the shared field declarations, and neither STATE, the T-136 condition nor custom fields', async () => {
      const codes = (await declared()).fields.map((f) => f.code);

      expect(codes).toEqual(fieldsService.fields().map((f) => f.code));
      expect(codes).not.toContain('STATE');
      expect(codes).not.toContain('SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY');
      expect(codes.some((code) => code.startsWith('CF_'))).toBe(false);
    });
  });

  describe('ASSOCIATE_TO_SUPPLIER', () => {
    it('declares one required REFERENCE parameter, supplierExternalId', async () => {
      const parameters = (await action('ASSOCIATE_TO_SUPPLIER')).parameters!;

      expect(parameters).toEqual([
        expect.objectContaining({
          code: 'supplierExternalId',
          type: 'REFERENCE',
          required: true,
          options: expect.any(Function),
        }),
      ]);
    });

    it('options list only SUPPLIER partners that have an externalId: code = externalId, label = name and externalId', async () => {
      getPartnersService.main.mockResolvedValue([supplier]);
      const resolver = (await action('ASSOCIATE_TO_SUPPLIER')).parameters![0].options!;

      const result = await resolver({ search: '10%', limit: 20 });

      expect(result).toEqual([{ code: 'S-100', label: 'Acme Supplies (S-100)' }]);
      const query = getPartnersService.main.mock.calls[0][0];
      expect(query.limit).toBe(20);
      expect(query.where.and).toEqual(
        expect.arrayContaining([
          { type: { contains: ['SUPPLIER'] } },
          { externalId: { isNull: false } },
          // `%` is plain text in a person's search.
          { or: [{ externalId: { iLike: '%10\\%%' } }, { tin: { iLike: '%10\\%%' } }] },
        ]),
      );
    });

    it('options narrow by codes', async () => {
      const resolver = (await action('ASSOCIATE_TO_SUPPLIER')).parameters![0].options!;

      await resolver({ codes: ['S-100'], limit: 5 });

      expect(getPartnersService.main.mock.calls[0][0].where.and).toContainEqual({
        externalId: { in: ['S-100'] },
      });
    });

    it('finds the supplier by externalId among SUPPLIER partners, writes businessPartnerId with the copied fiscal data and the copy trace, all through the action options', async () => {
      const output = await (
        await action('ASSOCIATE_TO_SUPPLIER')
      ).execute(context({ supplierExternalId: 'S-100' }));

      const query = getPartnersService.main.mock.calls[0][0];
      expect(query.where.and).toEqual(
        expect.arrayContaining([
          { type: { contains: ['SUPPLIER'] } },
          { externalId: { eq: 'S-100' } },
        ]),
      );
      expect(getPartnersService.main.mock.calls[0][2]).toEqual({ repositoryOptions: options });
      expect(copyService.supplier).toHaveBeenCalledWith(
        expect.objectContaining({
          businessPartnerId: PARTNER_ID,
          origin: 'RULES_ENGINE',
          accountId: null,
          invoice: expect.objectContaining({ id: INVOICE_ID, supplierTin: 'FR12345678901' }),
          handlerMeta: { repositoryOptions: options },
        }),
      );
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        {
          id: INVOICE_ID,
          businessPartnerId: PARTNER_ID,
          supplierTin: 'ES-B12345678',
          supplierLegalName: 'Acme Supplies',
        },
        undefined,
        { repositoryOptions: options },
      );
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'trace-1' }),
        { repositoryOptions: options },
      );
      expect(output).toEqual({ businessPartnerId: PARTNER_ID, supplierExternalId: 'S-100' });
    });

    it('fails with a clear error when no supplier has that externalId, and writes nothing', async () => {
      getPartnersService.main.mockResolvedValue([]);

      await expect(
        (await action('ASSOCIATE_TO_SUPPLIER')).execute(context({ supplierExternalId: 'NOPE' })),
      ).rejects.toThrow(/no supplier.*NOPE/i);
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('fails with a clear error when several suppliers share the externalId, and writes nothing', async () => {
      getPartnersService.main.mockResolvedValue([supplier, { ...supplier, id: 'partner-2' }]);

      await expect(
        (await action('ASSOCIATE_TO_SUPPLIER')).execute(context({ supplierExternalId: 'S-100' })),
      ).rejects.toThrow(/2 suppliers.*S-100/);
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });

    it('fails when the parameter is missing or blank', async () => {
      await expect((await action('ASSOCIATE_TO_SUPPLIER')).execute(context({}))).rejects.toThrow(
        /supplierExternalId/,
      );
      await expect(
        (await action('ASSOCIATE_TO_SUPPLIER')).execute(context({ supplierExternalId: '' })),
      ).rejects.toThrow(/supplierExternalId/);
    });
  });

  describe('ordering inside the table', () => {
    // One evaluation collects every rule before any action runs, so no rule sees the effect of an
    // action of the same evaluation. These fields resolve from persisted state, so a LATER evaluation
    // (the next step) sees the association an ASSOCIATE_TO_SUPPLIER wrote, even through a stale item.
    it('every supplier-dependent condition sees, through the SAME stale item, the supplier a previous ASSOCIATE_TO_SUPPLIER wrote', async () => {
      const item = staleItem();
      const supplierDependent = [
        'SUPPLIER_EXISTS',
        'SUPPLIER_MASTER_TIN',
        'SUPPLIER_MASTER_EXTERNAL_ID',
        'SUPPLIER_MASTER_NAME',
      ];
      const read = async () =>
        Promise.all(
          supplierDependent.map(async (code) => (await field(code)).resolve(item, options)),
        );

      expect(await read()).toEqual([null, null, null, null]);

      await (
        await action('ASSOCIATE_TO_SUPPLIER')
      ).execute(context({ supplierExternalId: 'S-100' }));

      expect(await read()).toEqual([true, 'ES-B12345678', 'S-100', 'Acme Supplies']);
    });
  });
});
