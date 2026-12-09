import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalSupplierLegalEntityConditionService } from '@app/business-partner-portal/shared/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineActionContext,
  type AutomationRulesEngineEntityDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService } from './business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService } from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration } from './business-partner-portal-purchase-invoice-header-rules-engine.registration.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

type Item = {
  id: string;
  stateId: string;
  businessPartnerId?: string | null;
  legalEntityId?: string | null;
};

describe('BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration', () => {
  const INVOICE_ID = 'invoice-1';
  const LEGAL_ENTITY_ID = 'legal-entity-1';
  const PARTNER_ID = 'partner-1';
  const options = { transaction: { tag: 'savepoint' } } as unknown as RepositoryOptions;

  const registrar = { registerEntity: vi.fn(), registerOperator: vi.fn() };
  const findInvoiceService = { main: vi.fn() };
  const updateInvoiceService = { main: vi.fn() };
  const deleteInvoiceService = { main: vi.fn() };
  const getPartnersService = { main: vi.fn() };
  const getAssignmentsService = { main: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const definitionReader = { listActiveDefinitions: vi.fn(), listActiveOptions: vi.fn() };
  const valueStore = { readByKey: vi.fn() };
  const positionsService = { main: vi.fn() };
  let registration: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration;
  let fieldsService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService;

  // The persisted invoice: what an action writes is what a later fact reads.
  let stored: Record<string, unknown>;
  const staleItem = (): Item => ({
    id: INVOICE_ID,
    stateId: 'state-processing',
    businessPartnerId: null,
    legalEntityId: LEGAL_ENTITY_ID,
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
    entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
    item: staleItem(),
    parameters,
    options,
    facts: { get: vi.fn() },
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    registrar.registerEntity.mockResolvedValue(undefined);
    definitionReader.listActiveDefinitions.mockResolvedValue([]);
    definitionReader.listActiveOptions.mockResolvedValue([]);
    valueStore.readByKey.mockResolvedValue({});
    positionsService.main.mockResolvedValue([]);
    stored = {
      id: INVOICE_ID,
      stateId: 'state-processing',
      state: { code: 'PROCESSING' },
      issues: [],
      stepTwoDiscrepancies: [],
      businessPartnerId: null,
      legalEntityId: LEGAL_ENTITY_ID,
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
    getAssignmentsService.main.mockImplementation(async () =>
      stored.businessPartnerId === PARTNER_ID ? [{ id: 'assignment-1' }] : [],
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration,
        // The real shared fields: the registration composes its vocabulary from them.
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
        // The real dictionary-derived fields: the registration appends them after its own.
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
        // The real T-136 condition: its field must resolve from persisted state inside this declaration.
        BusinessPartnerPortalSupplierLegalEntityConditionService,
        { provide: AUTOMATION_RULES_ENGINE_REGISTRAR, useValue: registrar },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoiceService,
        },
        {
          provide: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
          useValue: deleteInvoiceService,
        },
        { provide: BusinessPartnerPortalGetBusinessPartnersService, useValue: getPartnersService },
        {
          provide: BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
          useValue: getAssignmentsService,
        },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useValue: definitionReader },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: valueStore },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
          useValue: positionsService,
        },
      ],
    }).compile();

    registration = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration);
    fieldsService = moduleRef.get(
      BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
    );
  });

  describe('entity and vocabulary', () => {
    it('registers the invoice entity type ONCE at bootstrap, through the registrar token', async () => {
      await registration.onApplicationBootstrap();

      expect(registrar.registerEntity).toHaveBeenCalledTimes(1);
      expect(registrar.registerEntity.mock.calls[0][0]).toMatchObject({
        entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      });
    });

    it('registers invoice fields, supplier fields, supplier existence and the T-136 condition as comparable fields (criteria 1 and 6)', async () => {
      const codes = (await declared()).fields.map((f) => f.code);

      expect(codes).toEqual(
        expect.arrayContaining([
          'SUPPLIER_INVOICE_NUMBER',
          'ORIGINAL_SUPPLIER_INVOICE_NUMBER',
          'SUPPLIER_TIN',
          'SUPPLIER_LEGAL_NAME',
          'LEGAL_ENTITY_TIN',
          'CURRENCY_CODE',
          'TOTAL_AMOUNT',
          'SUPPLIER_EXISTS',
          'SUPPLIER_MASTER_TIN',
          'SUPPLIER_MASTER_EXTERNAL_ID',
          'SUPPLIER_MASTER_NAME',
          'SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY',
        ]),
      );
      expect(new Set(codes).size).toBe(codes.length);
    });

    it('declares no STATE field: the business table runs only in PROCESSING', async () => {
      const codes = (await declared()).fields.map((f) => f.code);

      expect(codes).not.toContain('STATE');
    });

    it('declares exactly DELETE, APPROVE, HOLD, REVIEW and FORWARD_PDF and no stateMachines binding, so the engine offers no MOVE_TO_STATE', async () => {
      const declaration = await declared();

      expect(declaration.actions.map((a) => a.code).sort()).toEqual([
        'APPROVE',
        'DELETE',
        'FORWARD_PDF',
        'HOLD',
        'REVIEW',
      ]);
      expect(declaration.stateMachines).toBeUndefined();
    });
  });

  describe('dictionary-derived fields', () => {
    const HEADER = 'BusinessPartnerPortalPurchaseInvoiceHeader';
    const POSITION = 'BusinessPartnerPortalPurchaseInvoicePosition';
    const definition = (overrides: Record<string, unknown>) => ({
      id: 'def-1',
      key: 'locator',
      type: 'TEXT',
      scale: null,
      required: false,
      searchable: false,
      filterable: false,
      labelI18n: { en: 'Locator', es: 'Localizador' },
      ...overrides,
    });
    const definitionsByEntityType = (header: unknown[], position: unknown[]) =>
      definitionReader.listActiveDefinitions.mockImplementation(async (entityType: string) =>
        entityType === HEADER ? header : position,
      );

    it('reads the active definitions of the HEADER and of the POSITION entity types once each at bootstrap', async () => {
      await registration.onApplicationBootstrap();

      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledTimes(2);
      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledWith(HEADER);
      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledWith(POSITION);
      expect(registrar.registerEntity).toHaveBeenCalledTimes(1);
    });

    it('registers the shared fields, the supplier/legal-entity condition and then the dictionary fields', async () => {
      definitionsByEntityType(
        [definition({ id: 'h', key: 'agencyCode' })],
        [definition({ id: 'l', key: 'locator' })],
      );

      const codes = (await declared()).fields.map((f) => f.code);
      const shared = fieldsService.fields().map((f) => f.code);

      expect(codes.slice(0, shared.length + 1)).toEqual([
        ...shared,
        'SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY',
      ]);
      expect(codes.slice(shared.length + 1)).toEqual(
        expect.arrayContaining([
          'CF_agencyCode',
          'LINE_CF_locator',
          'DISCREPANCY_SUPPLIER_INVOICE_NUMBER',
          'DISCREPANCY_LINE_CF_locator',
        ]),
      );
      expect(codes.filter((code) => code.startsWith('DISCREPANCY_'))).toHaveLength(23);
      expect(new Set(codes).size).toBe(codes.length);
    });

    it('names no field after a definition id', async () => {
      definitionsByEntityType(
        [definition({ id: 'id-header', key: 'agencyCode' })],
        [definition({ id: 'id-line', key: 'locator' })],
      );

      const codes = (await declared()).fields.map((f) => f.code);

      expect(codes.some((code) => code.includes('id-header') || code.includes('id-line'))).toBe(
        false,
      );
    });

    it('resolves a header custom field from the value store on the item id and the run options, and the line one per position', async () => {
      definitionsByEntityType(
        [definition({ id: 'h', key: 'agencyCode' })],
        [definition({ id: 'l', key: 'locator' })],
      );
      positionsService.main.mockResolvedValue([{ id: 'p1' }, { id: 'p2' }]);
      valueStore.readByKey.mockImplementation(async (entityType: string, id: string) =>
        entityType === HEADER ? { agencyCode: 'AG-1' } : id === 'p2' ? { locator: 'B2' } : {},
      );

      expect(await (await field('CF_agencyCode')).resolve(staleItem(), options)).toBe('AG-1');
      expect(await (await field('LINE_CF_locator')).resolve(staleItem(), options)).toEqual([
        null,
        'B2',
      ]);
      expect(valueStore.readByKey).toHaveBeenCalledWith(HEADER, INVOICE_ID, options);
      expect(valueStore.readByKey).toHaveBeenCalledWith(POSITION, 'p2', options);
    });

    it('resolves a discrepancy from the persisted column and false when it is empty', async () => {
      const discrepancy = await field('DISCREPANCY_SUPPLIER_INVOICE_NUMBER');

      expect(await discrepancy.resolve(staleItem(), options)).toBe(false);

      stored.stepTwoDiscrepancies = [
        { scope: 'HEADER', origin: 'FIXED', code: 'supplierInvoiceNumber', positionId: null },
      ];
      expect(await discrepancy.resolve(staleItem(), options)).toBe(true);
    });
  });

  describe('persisted resolution of fields', () => {
    it('SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY is the T-136 condition, resolved from the persisted supplier', async () => {
      const assigned = await field('SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY');
      expect(await assigned.resolve(staleItem(), options)).toBe(false);

      stored.businessPartnerId = PARTNER_ID;
      expect(await assigned.resolve(staleItem(), options)).toBe(true);
    });
  });

  describe('DELETE', () => {
    it('deletes the invoice through the delete SERVICE, with the action savepoint options', async () => {
      const output = await (await action('DELETE')).execute(context());

      expect(deleteInvoiceService.main).toHaveBeenCalledWith(INVOICE_ID, undefined, {
        repositoryOptions: options,
      });
      expect(output).toEqual({ deletedInvoiceId: INVOICE_ID });
    });

    it('reports the deleted document file in the output, so the evaluation deletes it after the commit', async () => {
      const deleted = { supplierDocumentId: 'doc-1', file: { filename: 'a.pdf' } };
      deleteInvoiceService.main.mockResolvedValue(deleted);

      const output = await (await action('DELETE')).execute(context());

      expect(output).toEqual({ deletedInvoiceId: INVOICE_ID, deletedSupplierDocument: deleted });
    });

    it('fails when the delete fails, so the engine records it as failed', async () => {
      deleteInvoiceService.main.mockRejectedValue(new Error('delete refused'));

      await expect((await action('DELETE')).execute(context())).rejects.toThrow('delete refused');
    });
  });

  describe('APPROVE', () => {
    const approved = { id: 'state-approved', code: 'APPROVED' };

    beforeEach(() => {
      stateReader.findStateByCode.mockResolvedValue(approved);
      transitioner.transition.mockResolvedValue(approved);
    });

    it('moves the PERSISTED PROCESSING state to APPROVED as an automatic transition with no account, then writes the stateId', async () => {
      const output = await (await action('APPROVE')).execute(context());

      expect(stateReader.findStateByCode).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'stateId',
        'APPROVED',
      );
      expect(transitioner.transition).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'stateId',
        INVOICE_ID,
        'state-processing',
        'state-approved',
        true,
        null,
        options,
      );
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: INVOICE_ID, stateId: 'state-approved' },
        undefined,
        { repositoryOptions: options },
      );
      expect(output).toEqual({
        fromStateId: 'state-processing',
        toStateId: 'state-approved',
        toStateCode: 'APPROVED',
      });
    });

    it.each(['EXTRACTED', 'IN_REVIEW', 'BLOCKED', 'APPROVED'])(
      'fails from %s and writes nothing: only PROCESSING approves',
      async (code) => {
        stored.state = { code };

        await expect((await action('APPROVE')).execute(context())).rejects.toThrow(/PROCESSING/);

        expect(transitioner.transition).not.toHaveBeenCalled();
        expect(updateInvoiceService.main).not.toHaveBeenCalled();
      },
    );

    it('fails when the state machine rejects the edge, and writes nothing', async () => {
      transitioner.transition.mockRejectedValue(new Error('no edge'));

      await expect((await action('APPROVE')).execute(context())).rejects.toThrow('no edge');
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });

    it('fails when APPROVED is not configured', async () => {
      stateReader.findStateByCode.mockResolvedValue(null);

      await expect((await action('APPROVE')).execute(context())).rejects.toThrow(/APPROVED/);
    });
  });

  describe('HOLD', () => {
    const blocked = { id: 'state-blocked', code: 'BLOCKED' };

    beforeEach(() => {
      stateReader.findStateByCode.mockResolvedValue(blocked);
      transitioner.transition.mockResolvedValue(blocked);
    });

    it('declares one required NUMBER parameter, days', async () => {
      expect((await action('HOLD')).parameters).toEqual([
        expect.objectContaining({ code: 'days', type: 'NUMBER', required: true }),
      ]);
    });

    it('moves the PERSISTED state to BLOCKED as an automatic transition, writes the stateId and HELD together and reports the days', async () => {
      const output = await (await action('HOLD')).execute(context({ days: 3 }));

      expect(stateReader.findStateByCode).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'stateId',
        'BLOCKED',
      );
      expect(transitioner.transition).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'stateId',
        INVOICE_ID,
        'state-processing',
        'state-blocked',
        true,
        null,
        options,
      );
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: INVOICE_ID, stateId: 'state-blocked', issues: ['HELD'] },
        undefined,
        { repositoryOptions: options },
      );
      expect(output).toEqual({
        fromStateId: 'state-processing',
        toStateId: 'state-blocked',
        toStateCode: 'BLOCKED',
        days: 3,
      });
    });

    it.each([[0], [-1], [1.5], ['abc'], [undefined], [null]])(
      'rejects days = %s and moves nothing',
      async (days) => {
        await expect((await action('HOLD')).execute(context({ days }))).rejects.toThrow(/days/);
        expect(transitioner.transition).not.toHaveBeenCalled();
        expect(updateInvoiceService.main).not.toHaveBeenCalled();
      },
    );

    it('fails when BLOCKED is not configured', async () => {
      stateReader.findStateByCode.mockResolvedValue(null);

      await expect((await action('HOLD')).execute(context({ days: 3 }))).rejects.toThrow(/BLOCKED/);
    });

    it('fails, through the missing edge, when the invoice already left PROCESSING (a REVIEW ran first)', async () => {
      stored.state = { code: 'IN_REVIEW' };
      transitioner.transition.mockRejectedValue(new Error('no edge IN_REVIEW -> BLOCKED'));

      await expect((await action('HOLD')).execute(context({ days: 3 }))).rejects.toThrow('no edge');
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });
  });

  describe('REVIEW', () => {
    const inReview = { id: 'state-in-review', code: 'IN_REVIEW' };

    beforeEach(() => {
      stateReader.findStateByCode.mockResolvedValue(inReview);
      transitioner.transition.mockResolvedValue(inReview);
    });

    it('declares no parameter', async () => {
      expect((await action('REVIEW')).parameters ?? []).toEqual([]);
    });

    it('moves the invoice to IN_REVIEW as an automatic transition and writes the stateId and RULE_REVIEW together', async () => {
      const output = await (await action('REVIEW')).execute(context());

      expect(transitioner.transition).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'stateId',
        INVOICE_ID,
        'state-processing',
        'state-in-review',
        true,
        null,
        options,
      );
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: INVOICE_ID, stateId: 'state-in-review', issues: ['RULE_REVIEW'] },
        undefined,
        { repositoryOptions: options },
      );
      expect(output).toEqual({
        fromStateId: 'state-processing',
        toStateId: 'state-in-review',
        toStateCode: 'IN_REVIEW',
      });
    });

    it('keeps the issues the row already holds', async () => {
      stored.issues = ['TAX_ERROR'];

      await (await action('REVIEW')).execute(context());

      expect(updateInvoiceService.main.mock.calls[0][0].issues).toEqual([
        'TAX_ERROR',
        'RULE_REVIEW',
      ]);
    });

    it('fails when the state machine rejects the edge, and writes nothing', async () => {
      transitioner.transition.mockRejectedValue(new Error('no edge'));

      await expect((await action('REVIEW')).execute(context())).rejects.toThrow('no edge');
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });
  });

  describe('actions of one evaluation share the persisted state', () => {
    const states: Record<string, { id: string; code: string }> = {
      BLOCKED: { id: 'state-blocked', code: 'BLOCKED' },
      IN_REVIEW: { id: 'state-in-review', code: 'IN_REVIEW' },
      APPROVED: { id: 'state-approved', code: 'APPROVED' },
    };
    const edges = new Set(['PROCESSING>BLOCKED', 'PROCESSING>IN_REVIEW', 'PROCESSING>APPROVED']);

    beforeEach(() => {
      stateReader.findStateByCode.mockImplementation(
        async (_type: string, _field: string, code: string) => states[code],
      );
      // The machine knows only the edges out of PROCESSING; a write moves the persisted state.
      transitioner.transition.mockImplementation(
        async (
          _type: string,
          _field: string,
          _id: string,
          fromStateId: string,
          toStateId: string,
        ) => {
          const from = stored.state as { code: string };
          const to = Object.values(states).find(({ id }) => id === toStateId)!;
          if (fromStateId !== 'state-processing' && !edges.has(`${from.code}>${to.code}`)) {
            throw new Error(`No automatic transition from "${from.code}" to "${to.code}"`);
          }
          return to;
        },
      );
      updateInvoiceService.main.mockImplementation(async (payload: Record<string, unknown>) => {
        Object.assign(stored, payload);
        stored.state = Object.values(states).find(({ id }) => id === payload.stateId);
      });
    });

    it('HOLD then APPROVE: the invoice ends BLOCKED holding HELD and the APPROVE fails', async () => {
      await (await action('HOLD')).execute(context({ days: 3 }));

      await expect((await action('APPROVE')).execute(context())).rejects.toThrow(/PROCESSING/);

      expect(stored.state).toEqual(states.BLOCKED);
      expect(stored.issues).toEqual(['HELD']);
    });

    it('REVIEW then APPROVE: the invoice ends IN_REVIEW holding RULE_REVIEW and the APPROVE fails', async () => {
      await (await action('REVIEW')).execute(context());

      await expect((await action('APPROVE')).execute(context())).rejects.toThrow(/PROCESSING/);

      expect(stored.state).toEqual(states.IN_REVIEW);
      expect(stored.issues).toEqual(['RULE_REVIEW']);
    });

    it('REVIEW then HOLD: the HOLD fails through the missing edge and undoes nothing', async () => {
      await (await action('REVIEW')).execute(context());

      await expect((await action('HOLD')).execute(context({ days: 2 }))).rejects.toThrow(
        /No automatic transition/,
      );

      expect(stored.state).toEqual(states.IN_REVIEW);
      expect(stored.issues).toEqual(['RULE_REVIEW']);
    });
  });

  describe('FORWARD_PDF', () => {
    it('declares one required EMAIL_LIST parameter, recipients', async () => {
      expect((await action('FORWARD_PDF')).parameters).toEqual([
        expect.objectContaining({ code: 'recipients', type: 'EMAIL_LIST', required: true }),
        expect.objectContaining({
          code: 'subject',
          label: 'Subject',
          type: 'TEXT',
          required: false,
        }),
        expect.objectContaining({
          code: 'body',
          label: 'Body',
          type: 'MULTILINE_TEXT',
          required: false,
        }),
      ]);
    });

    it('reports the destination mailboxes as its output and writes nothing: the mail leaves after the commit', async () => {
      const recipients = ['a@contoso.com', 'b@contoso.com'];

      const output = await (await action('FORWARD_PDF')).execute(context({ recipients }));

      expect(output).toEqual({ recipients, subject: null, body: null });
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });

    it('reports the configured subject and body next to the recipients', async () => {
      const recipients = ['a@contoso.com'];

      const output = await (
        await action('FORWARD_PDF')
      ).execute(context({ recipients, subject: 'Please review', body: 'See the attachment.' }));

      expect(output).toEqual({ recipients, subject: 'Please review', body: 'See the attachment.' });
    });

    it.each([
      ['undefined', undefined],
      ['null', null],
      ['empty', ''],
      ['whitespace only', ' \n\t '],
    ])('reports a %s subject and body as null', async (_label, blank) => {
      const output = await (
        await action('FORWARD_PDF')
      ).execute(context({ recipients: ['a@contoso.com'], subject: blank, body: blank }));

      expect(output).toEqual({ recipients: ['a@contoso.com'], subject: null, body: null });
    });

    it('keeps the inner line breaks of the body and trims only its edges', async () => {
      const output = await (
        await action('FORWARD_PDF')
      ).execute(
        context({
          recipients: ['a@contoso.com'],
          body: '\n  Hello,\n\nThe invoice is attached.\n\nRegards \n',
        }),
      );

      expect(output).toEqual({
        recipients: ['a@contoso.com'],
        subject: null,
        body: 'Hello,\n\nThe invoice is attached.\n\nRegards',
      });
    });

    it('reports a padded subject and body trimmed', async () => {
      const output = await (
        await action('FORWARD_PDF')
      ).execute(
        context({
          recipients: ['a@contoso.com'],
          subject: '  Please review \n',
          body: '\tDetails  ',
        }),
      );

      expect(output).toEqual({
        recipients: ['a@contoso.com'],
        subject: 'Please review',
        body: 'Details',
      });
    });
  });
});
