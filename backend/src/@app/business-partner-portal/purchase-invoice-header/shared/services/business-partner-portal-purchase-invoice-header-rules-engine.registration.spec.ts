import { automationRulesEngineEquals } from '@app/automation/shared/index.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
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
  let registration: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration;
  let fieldsService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService;

  // The persisted invoice: what an action writes is what a later fact reads.
  let stored: Record<string, unknown>;
  const staleItem = (): Item => ({
    id: INVOICE_ID,
    stateId: 'state-extracted',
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
    stored = {
      id: INVOICE_ID,
      stateId: 'state-extracted',
      state: { code: 'EXTRACTED' },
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
          'SUPPLIER_TIN',
          'SUPPLIER_LEGAL_NAME',
          'LEGAL_ENTITY_TIN',
          'CURRENCY_CODE',
          'TOTAL_AMOUNT',
          'STATE',
          'SUPPLIER_EXISTS',
          'SUPPLIER_MASTER_TIN',
          'SUPPLIER_MASTER_EXTERNAL_ID',
          'SUPPLIER_MASTER_NAME',
          'SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY',
        ]),
      );
      expect(new Set(codes).size).toBe(codes.length);
    });

    it('types STATE as OPTIONS with a resolver', async () => {
      const state = await field('STATE');

      expect(state.valueType).toBe('OPTIONS');
      expect(typeof state.options).toBe('function');
    });

    it('STATE options list the invoice state codes and filter by codes', async () => {
      const resolver = (await field('STATE')).options!;

      const all = await resolver({ limit: 50 });
      expect(all.map((o) => o.code)).toContain('READY_TO_SEND');

      expect(await resolver({ codes: ['HELD'], limit: 50 })).toEqual([
        expect.objectContaining({ code: 'HELD' }),
      ]);
    });

    it('declares exactly DELETE, APPROVE, FORWARD_PDF and HOLD and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)', async () => {
      const declaration = await declared();

      expect(declaration.actions.map((a) => a.code).sort()).toEqual([
        'APPROVE',
        'DELETE',
        'FORWARD_PDF',
        'HOLD',
      ]);
      expect(declaration.stateMachine).toBeDefined();
    });

    it('starts with the shared field declarations, followed by STATE and the T-136 condition', async () => {
      const codes = (await declared()).fields.map((f) => f.code);
      const shared = fieldsService.fields().map((f) => f.code);

      expect(codes).toEqual([...shared, 'STATE', 'SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY']);
    });
  });

  describe('custom field definitions of the header', () => {
    const HEADER = 'BusinessPartnerPortalPurchaseInvoiceHeader';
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
    const customFields = async () =>
      (await declared()).fields.filter((f) => f.code.startsWith('CF_'));

    it('reads the active definitions of the HEADER entity type once at bootstrap, and none of the position', async () => {
      await registration.onApplicationBootstrap();

      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledTimes(1);
      expect(definitionReader.listActiveDefinitions).toHaveBeenCalledWith(HEADER);
    });

    it('declares no extra field when the client has no definition', async () => {
      expect(await customFields()).toEqual([]);
    });

    it('adds one comparable field per definition, after the static ones, coded CF_ + the definition id, labelled from labelI18n', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        definition({ id: 'a', key: 'locator' }),
        definition({ id: 'b', key: 'distribution-code', labelI18n: { es: 'Código de reparto' } }),
        definition({ id: 'c', key: 'po number', labelI18n: null }),
      ]);

      const fields = await customFields();

      expect(fields.map((f) => [f.code, f.label])).toEqual([
        ['CF_a', 'Locator'],
        ['CF_b', 'Código de reparto'],
        ['CF_c', 'po number'],
      ]);
      const all = (await declared()).fields.map((f) => f.code);
      expect(all.slice(-3)).toEqual(['CF_a', 'CF_b', 'CF_c']);
    });

    it('codes each field CF_ + the definition id, so keys differing only by case or punctuation stay distinct', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        definition({ id: 'id-upper', key: 'Locator' }),
        definition({ id: 'id-lower', key: 'locator' }),
        definition({ id: 'id-dash', key: 'po-number' }),
        definition({ id: 'id-underscore', key: 'po_number' }),
      ]);

      expect((await customFields()).map((f) => f.code)).toEqual([
        'CF_id-upper',
        'CF_id-lower',
        'CF_id-dash',
        'CF_id-underscore',
      ]);
    });

    it('never collides with a static code, even for a key equal to one', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        definition({ id: 'a', key: 'SUBTOTAL' }),
        definition({ id: 'b', key: 'state' }),
        definition({ id: 'c', key: 'supplier_tin' }),
      ]);

      const codes = (await declared()).fields.map((f) => f.code);

      expect(new Set(codes).size).toBe(codes.length);
    });

    it.each([
      ['TEXT', 'TEXT'],
      ['NUMBER', 'NUMBER'],
      ['DATE', 'TEXT'],
      ['BOOLEAN', 'BOOLEAN'],
      ['SELECT', 'OPTIONS'],
    ])('maps a %s definition to a %s field', async (type, valueType) => {
      definitionReader.listActiveDefinitions.mockResolvedValue([definition({ type })]);

      const [custom] = await customFields();

      expect(custom.valueType).toBe(valueType);
      expect(typeof custom.options).toBe(valueType === 'OPTIONS' ? 'function' : 'undefined');
    });

    it.each(['MULTISELECT', 'ENCRYPTED'])('does not register a %s definition', async (type) => {
      definitionReader.listActiveDefinitions.mockResolvedValue([definition({ type })]);

      expect(await customFields()).toEqual([]);
    });

    it('resolves the value by key through the value store, on the item id and the run options', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([definition({ key: 'locator' })]);
      valueStore.readByKey.mockResolvedValue({ locator: 'L-77', other: 'x' });

      const resolved = await (await field('CF_def-1')).resolve(staleItem(), options);

      expect(resolved).toBe('L-77');
      expect(valueStore.readByKey).toHaveBeenCalledWith(HEADER, INVOICE_ID, options);
    });

    it('resolves null when the invoice has no value for the key', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([definition({ key: 'locator' })]);

      expect(await (await field('CF_def-1')).resolve(staleItem(), options)).toBeNull();
    });

    it('resolves a NUMBER as a number', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        definition({ key: 'weight', type: 'NUMBER' }),
      ]);
      valueStore.readByKey.mockResolvedValue({ weight: '12.50' });

      expect(await (await field('CF_def-1')).resolve(staleItem(), options)).toBe(12.5);
    });

    it('resolves a stored BOOLEAN so a rule value of true matches, and a missing value matches neither true nor false', async () => {
      definitionReader.listActiveDefinitions.mockResolvedValue([
        definition({ key: 'urgent', type: 'BOOLEAN' }),
      ]);
      const urgent = await field('CF_def-1');

      valueStore.readByKey.mockResolvedValue({ urgent: true });
      const fact = await urgent.resolve(staleItem(), options);

      expect(fact).toBe(true);
      expect(automationRulesEngineEquals(fact, { value: 'true', values: null })).toBe(true);
      expect(automationRulesEngineEquals(fact, { value: 'false', values: null })).toBe(false);

      valueStore.readByKey.mockResolvedValue({});
      const missing = await urgent.resolve(staleItem(), options);

      expect(missing).toBeNull();
      expect(automationRulesEngineEquals(missing, { value: 'true', values: null })).toBe(false);
      expect(automationRulesEngineEquals(missing, { value: 'false', values: null })).toBe(false);
    });

    describe('SELECT', () => {
      const optionRows = [
        { id: 'o-1', code: 'NORTH', labelI18n: { en: 'North region' } },
        { id: 'o-2', code: 'SOUTH', labelI18n: { en: 'South region' } },
        { id: 'o-3', code: 'EAST', labelI18n: null },
      ];

      beforeEach(() => {
        definitionReader.listActiveDefinitions.mockResolvedValue([
          definition({ id: 'def-zone', key: 'zone', type: 'SELECT' }),
        ]);
        definitionReader.listActiveOptions.mockResolvedValue(optionRows);
      });

      it('offers the active options of the definition as code and label, filtered by codes, search and limit', async () => {
        const resolver = (await field('CF_def-zone')).options!;

        expect(await resolver({ limit: 50 })).toEqual([
          { code: 'NORTH', label: 'North region' },
          { code: 'SOUTH', label: 'South region' },
          { code: 'EAST', label: 'EAST' },
        ]);
        expect(definitionReader.listActiveOptions).toHaveBeenCalledWith('def-zone');
        expect(await resolver({ codes: ['SOUTH'], limit: 50 })).toEqual([
          { code: 'SOUTH', label: 'South region' },
        ]);
        expect(await resolver({ search: 'north', limit: 50 })).toEqual([
          { code: 'NORTH', label: 'North region' },
        ]);
        expect(await resolver({ limit: 1 })).toHaveLength(1);
      });

      it('resolves the stored option id to its code, the value a rule compares', async () => {
        valueStore.readByKey.mockResolvedValue({ zone: 'o-2' });

        expect(await (await field('CF_def-zone')).resolve(staleItem(), options)).toBe('SOUTH');
        expect(definitionReader.listActiveOptions).toHaveBeenCalledWith('def-zone', options);
      });

      it('resolves null when the stored option is no longer active', async () => {
        valueStore.readByKey.mockResolvedValue({ zone: 'o-gone' });

        expect(await (await field('CF_def-zone')).resolve(staleItem(), options)).toBeNull();
      });

      it('resolves null, without reading options, when there is no value', async () => {
        expect(await (await field('CF_def-zone')).resolve(staleItem(), options)).toBeNull();
        expect(definitionReader.listActiveOptions).not.toHaveBeenCalledWith('def-zone', options);
      });
    });
  });

  describe('persisted resolution of fields', () => {
    it('reads STATE as the persisted state code', async () => {
      stored.state = { code: 'HELD' };

      expect(await (await field('STATE')).resolve(staleItem(), options)).toBe('HELD');
    });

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

  describe('APPROVE and MOVE_TO_STATE share the state binding', () => {
    const readyToSend = { id: 'state-ready', code: 'READY_TO_SEND' };

    beforeEach(() => {
      stateReader.findStateByCode.mockResolvedValue(readyToSend);
      transitioner.transition.mockResolvedValue(readyToSend);
    });

    it('APPROVE moves the PERSISTED state to READY_TO_SEND as an automatic transition with no account, then writes the stateId', async () => {
      stored.stateId = 'state-persisted';

      const output = await (await action('APPROVE')).execute(context());

      expect(stateReader.findStateByCode).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'READY_TO_SEND',
      );
      expect(transitioner.transition).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        INVOICE_ID,
        'state-persisted',
        'state-ready',
        true,
        null,
        options,
      );
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: INVOICE_ID, stateId: 'state-ready' },
        undefined,
        { repositoryOptions: options },
      );
      expect(output).toEqual({
        fromStateId: 'state-persisted',
        toStateId: 'state-ready',
        toStateCode: 'READY_TO_SEND',
      });
    });

    it('APPROVE on an invoice already READY_TO_SEND changes nothing', async () => {
      stored.stateId = 'state-ready';

      const output = await (await action('APPROVE')).execute(context());

      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
      expect(output).toEqual({ isUnchanged: true });
    });

    it('APPROVE fails when the state machine rejects the edge, and writes nothing', async () => {
      transitioner.transition.mockRejectedValue(new Error('no edge'));

      await expect((await action('APPROVE')).execute(context())).rejects.toThrow('no edge');
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });

    it('APPROVE fails when READY_TO_SEND is not configured', async () => {
      stateReader.findStateByCode.mockResolvedValue(null);

      await expect((await action('APPROVE')).execute(context())).rejects.toThrow(/READY_TO_SEND/);
    });

    it('the state binding reads the item stateId and writes it through the invoice update service with the given options', async () => {
      const binding = (await declared()).stateMachine!;

      expect(binding.readStateId(staleItem())).toBe('state-extracted');

      await binding.writeStateId(INVOICE_ID, 'state-x', options);
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: INVOICE_ID, stateId: 'state-x' },
        undefined,
        { repositoryOptions: options },
      );
    });
  });

  describe('HOLD', () => {
    const held = { id: 'state-held', code: 'HELD' };

    beforeEach(() => {
      stateReader.findStateByCode.mockResolvedValue(held);
      transitioner.transition.mockResolvedValue(held);
    });

    it('declares one required NUMBER parameter, days', async () => {
      expect((await action('HOLD')).parameters).toEqual([
        expect.objectContaining({ code: 'days', type: 'NUMBER', required: true }),
      ]);
    });

    it('moves the PERSISTED state to HELD as an automatic transition, writes the stateId and reports the days', async () => {
      stored.stateId = 'state-persisted';

      const output = await (await action('HOLD')).execute(context({ days: 3 }));

      expect(stateReader.findStateByCode).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        'HELD',
      );
      expect(transitioner.transition).toHaveBeenCalledWith(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        INVOICE_ID,
        'state-persisted',
        'state-held',
        true,
        null,
        options,
      );
      expect(updateInvoiceService.main).toHaveBeenCalledWith(
        { id: INVOICE_ID, stateId: 'state-held' },
        undefined,
        { repositoryOptions: options },
      );
      expect(output).toEqual({
        fromStateId: 'state-persisted',
        toStateId: 'state-held',
        toStateCode: 'HELD',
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

    it('on an invoice already HELD changes nothing', async () => {
      stored.stateId = 'state-held';

      const output = await (await action('HOLD')).execute(context({ days: 3 }));

      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(output).toEqual({ isUnchanged: true });
    });

    it('fails when HELD is not configured', async () => {
      stateReader.findStateByCode.mockResolvedValue(null);

      await expect((await action('HOLD')).execute(context({ days: 3 }))).rejects.toThrow(/HELD/);
    });
  });

  describe('FORWARD_PDF', () => {
    it('declares one required EMAIL_LIST parameter, recipients', async () => {
      expect((await action('FORWARD_PDF')).parameters).toEqual([
        expect.objectContaining({ code: 'recipients', type: 'EMAIL_LIST', required: true }),
      ]);
    });

    it('reports the destination mailboxes as its output and writes nothing: the mail leaves after the commit', async () => {
      const recipients = ['a@contoso.com', 'b@contoso.com'];

      const output = await (await action('FORWARD_PDF')).execute(context({ recipients }));

      expect(output).toEqual({ recipients });
      expect(updateInvoiceService.main).not.toHaveBeenCalled();
    });
  });
});
