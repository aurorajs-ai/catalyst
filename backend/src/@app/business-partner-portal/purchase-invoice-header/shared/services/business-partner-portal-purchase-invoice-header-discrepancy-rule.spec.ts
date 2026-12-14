import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import {
  automationRulesEngineEquals,
  automationRulesEngineRun,
  type AutomationRulesEngineRunRule,
} from '@app/automation/shared/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE as CUSTOM_FIELD_ENTITY_TYPE } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { BusinessPartnerPortalSupplierLegalEntityConditionService } from '@app/business-partner-portal/shared/services/business-partner-portal-supplier-legal-entity-condition.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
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
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from './business-partner-portal-purchase-invoice-header-issue.types.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService } from './business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration } from './business-partner-portal-purchase-invoice-header-rules-engine.registration.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from './business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';

/**
 * A DISCREPANCY_* condition read from the persisted `stepTwoDiscrepancies` column fires the rule,
 * without the database: the REAL registration (its declared fields and its REVIEW action, which
 * sets RULE_REVIEW and moves PROCESSING -> IN_REVIEW), the REAL run function and the built-in
 * EQUALS operator. Only the state-machine ports, the persisted-invoice reader, the update service
 * and the custom-field/position readers are fakes.
 */
describe('discrepancy rule end to end in the rules engine', () => {
  const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
  const STATE_PROCESSING = 'state-processing';
  const STATE_IN_REVIEW = 'state-in-review';
  const runOptions = { transaction: { tag: 'run' } } as unknown as RepositoryOptions;

  const reader = { findStateByCode: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const updateInvoice = { main: vi.fn() };
  const positionsMain = vi.fn();
  const persisted = vi.fn();
  let declaration: AutomationRulesEngineEntityDeclaration<Item>;

  const customDefinition = (key: string) => ({
    id: `def-${key}`,
    key,
    type: 'TEXT',
    scale: null,
    required: false,
    searchable: false,
    filterable: false,
    labelI18n: { en: key },
  });

  const discrepancy = (
    overrides: Partial<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy>,
  ): BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy => ({
    scope: Scope.HEADER,
    origin: Origin.FIXED,
    code: 'supplierInvoiceNumber',
    positionId: null,
    ...overrides,
  });

  /** The invoice as the engine hands it; the column is read persisted, through the fields service. */
  const item = (stored: BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[]): Item => {
    persisted.mockResolvedValue({
      stepTwoDiscrepancies: stored,
      stateId: STATE_PROCESSING,
      issues: [],
    });

    return {
      id: 'invoice-1',
      stateId: STATE_PROCESSING,
      businessPartnerId: null,
      legalEntityId: 'legal-entity-1',
    };
  };

  const reviewWhen = (
    fieldCode: string,
    value: 'true' | 'false',
  ): AutomationRulesEngineRunRule => ({
    id: 'rule-1',
    rowId: 1,
    definitionId: 'definition-1',
    definitionRowId: 'definition-row-1',
    name: `${fieldCode} EQUALS ${value} sends the invoice to review`,
    priority: 10,
    isStopsEvaluation: false,
    conditions: [
      {
        id: 'condition-1',
        rowId: 1,
        fieldCode,
        operatorCode: 'EQUALS',
        value,
        values: null,
      },
    ],
    actions: [
      {
        id: 'action-1',
        rowId: 1,
        actionTypeCode: 'REVIEW',
        sort: 0,
        parameters: {},
      },
    ],
  });

  // Mirrors `AutomationRulesEngineEvaluatorAdapter`: the rest of the wiring there is I/O.
  const run = (rules: AutomationRulesEngineRunRule[], invoice: Item) =>
    automationRulesEngineRun<Item>({
      entityType: ENTITY_TYPE,
      item: invoice,
      rules,
      options: runOptions,
      findField: (code) => declaration.fields.find((field) => field.code === code),
      findOperator: (code) =>
        code === 'EQUALS' ? { evaluate: automationRulesEngineEquals } : undefined,
      findAction: (code) => declaration.actions.find((action) => action.code === code),
      runInSavepoint: (callback) => callback(runOptions),
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    reader.findStateByCode.mockResolvedValue({ id: STATE_IN_REVIEW, code: 'IN_REVIEW' });
    transitioner.transition.mockResolvedValue(undefined);
    updateInvoice.main.mockResolvedValue(undefined);
    positionsMain.mockResolvedValue([
      { id: 'position-1' },
      { id: 'position-2' },
      { id: 'position-3' },
    ]);

    const registerEntity = vi.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration,
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
        { provide: AUTOMATION_RULES_ENGINE_REGISTRAR, useValue: { registerEntity } },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: reader },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        {
          provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER,
          useValue: {
            listActiveOptions: vi.fn().mockResolvedValue([]),
            listActiveDefinitions: vi.fn(async (entityType: string) =>
              entityType === CUSTOM_FIELD_ENTITY_TYPE.HEADER
                ? [customDefinition('agencyCode')]
                : [customDefinition('locator')],
            ),
          },
        },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: { readByKey: vi.fn() } },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
          useValue: { main: positionsMain },
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
          useValue: { persisted, fields: () => [] },
        },
        {
          provide: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
          useValue: updateInvoice,
        },
        { provide: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService, useValue: {} },
        {
          provide: BusinessPartnerPortalSupplierLegalEntityConditionService,
          useValue: {
            field: () => ({
              code: 'SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY',
              label: 'Supplier assigned',
              valueType: 'BOOLEAN',
              resolve: vi.fn(),
            }),
          },
        },
      ],
    }).compile();

    await moduleRef
      .get(BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration)
      .onApplicationBootstrap();
    declaration = registerEntity.mock.calls[0][0];
  });

  const expectNoMove = () => {
    expect(reader.findStateByCode).not.toHaveBeenCalled();
    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(updateInvoice.main).not.toHaveBeenCalled();
  };

  const expectMovedToInReview = () => {
    expect(transitioner.transition).toHaveBeenCalledTimes(1);
    expect(transitioner.transition).toHaveBeenCalledWith(
      ENTITY_TYPE,
      'stateId',
      'invoice-1',
      STATE_PROCESSING,
      STATE_IN_REVIEW,
      true,
      null,
      runOptions,
    );
    expect(updateInvoice.main).toHaveBeenCalledWith(
      { id: 'invoice-1', stateId: STATE_IN_REVIEW, issues: [ISSUE.RULE_REVIEW] },
      undefined,
      { repositoryOptions: runOptions },
    );
  };

  const lineEntry = (positionNumber: number) =>
    discrepancy({
      scope: Scope.LINE,
      origin: Origin.CUSTOM,
      code: 'locator',
      positionId: `position-${positionNumber}`,
    });
  // Line 2 of 3 is the only discrepant one.
  const secondOfThreeDiscrepant = [lineEntry(2)];

  describe('with a rule on ANOTHER field', () => {
    it('(a) does not review the invoice when only a line entry is stored', async () => {
      const result = await run(
        [reviewWhen('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', 'true')],
        item(secondOfThreeDiscrepant),
      );

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.facts.DISCREPANCY_SUPPLIER_INVOICE_NUMBER).toBe(false);
      expectNoMove();
    });
  });

  describe('with DISCREPANCY_LINE_CF_locator EQUALS true -> REVIEW', () => {
    const rules = [reviewWhen('DISCREPANCY_LINE_CF_locator', 'true')];

    it('(b) sends the invoice to IN_REVIEW when line 2 of 3 is discrepant', async () => {
      const result = await run(rules, item(secondOfThreeDiscrepant));

      expect(result.rules[0].isMatched).toBe(true);
      expect(result.facts.DISCREPANCY_LINE_CF_locator).toEqual([false, true, false]);
      expect(result.rules[0].actions[0]).toMatchObject({ status: 'succeeded' });
      expectMovedToInReview();
    });

    it('(c) does not review it when no line is discrepant', async () => {
      const result = await run(rules, item([]));

      expect(result.rules[0].isMatched).toBe(false);
      expectNoMove();
    });

    it('(d) does not review it when the column was emptied by a reprocess', async () => {
      const result = await run(rules, item([]));

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0]).toMatchObject({ outcome: 'not-held' });
      expect(result.facts.DISCREPANCY_LINE_CF_locator).toEqual([false, false, false]);
      expectNoMove();
    });
  });

  describe('with DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true (FIXED header field) -> REVIEW', () => {
    const rules = [reviewWhen('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', 'true')];

    it('(e) sends the invoice to IN_REVIEW when the header read is discrepant', async () => {
      const result = await run(rules, item([discrepancy({})]));

      expect(result.rules[0].isMatched).toBe(true);
      expectMovedToInReview();
    });

    it('(f) does not review it with an empty column, the fact being false', async () => {
      const result = await run(rules, item([]));

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0]).toMatchObject({ outcome: 'not-held' });
      expect(result.facts.DISCREPANCY_SUPPLIER_INVOICE_NUMBER).toBe(false);
      expectNoMove();
    });
  });

  describe('with DISCREPANCY_LINE_CF_locator EQUALS false -> REVIEW', () => {
    it('(g) holds with line 2 of 3 discrepant, because lines 1 and 3 are not (per-line semantics)', async () => {
      const result = await run(
        [reviewWhen('DISCREPANCY_LINE_CF_locator', 'false')],
        item(secondOfThreeDiscrepant),
      );

      expect(result.rules[0].isMatched).toBe(true);
      expectMovedToInReview();
    });
  });
});
