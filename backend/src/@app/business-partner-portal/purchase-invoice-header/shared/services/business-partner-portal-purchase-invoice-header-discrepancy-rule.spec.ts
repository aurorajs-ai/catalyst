import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import {
  AutomationRulesEngineMoveToStateService,
  automationRulesEngineEquals,
  automationRulesEngineRun,
  type AutomationRulesEngineRunRule,
} from '@app/automation/shared/index.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
  type AutomationRulesEngineFieldDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../../../shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineBusinessItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.js';

/**
 * Acceptance criterion 4 of T-277 end to end, without the database: the REAL field declarations of
 * the dictionary service, the REAL run function and the built-in EQUALS operator, and the REAL
 * `MOVE_TO_STATE` service wired the way the evaluator adapter wires it. Only the state-machine
 * ports and the custom-field/position readers are fakes.
 */
describe('discrepancy rule end to end in the rules engine', () => {
  const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
  const STATE_EXTRACTED = 'state-extracted';
  const STATE_IN_REVIEW = 'state-in-review';
  const runOptions = { transaction: { tag: 'run' } } as unknown as RepositoryOptions;

  const reader = { findStateByCode: vi.fn() };
  const transitioner = { transition: vi.fn() };
  const writeStateId = vi.fn();
  const positionsMain = vi.fn();
  let fields: AutomationRulesEngineFieldDeclaration<Item>[];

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

  const discrepantRead = (
    overrides: Partial<BusinessPartnerPortalExtractionStepTwoFieldRead>,
  ): BusinessPartnerPortalExtractionStepTwoFieldRead =>
    ({
      scope: Scope.HEADER,
      origin: Origin.FIXED,
      code: 'supplierInvoiceNumber',
      positionId: null,
      positionNumber: null,
      stepOneValue: null,
      stepOneConfidence: null,
      stepTwoValue: null,
      discardedValues: [],
      outcome: 'REPLACED',
      isDiscrepant: true,
      ...overrides,
    }) as BusinessPartnerPortalExtractionStepTwoFieldRead;

  const item = (stepTwoFieldReads: Item['stepTwoFieldReads']): Item => ({
    id: 'invoice-1',
    stateId: STATE_EXTRACTED,
    businessPartnerId: null,
    legalEntityId: 'legal-entity-1',
    stepTwoFieldReads,
  });

  const moveToInReviewWhen = (
    fieldCode: string,
    value: 'true' | 'false',
  ): AutomationRulesEngineRunRule => ({
    id: 'rule-1',
    rowId: 1,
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
        actionTypeCode: AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
        sort: 0,
        parameters: { stateCode: 'IN_REVIEW' },
      },
    ],
  });

  // Mirrors `AutomationRulesEngineEvaluatorAdapter`: the rest of the wiring there is I/O.
  const run = (rules: AutomationRulesEngineRunRule[], invoice: Item) => {
    const moveToState = new AutomationRulesEngineMoveToStateService(
      reader as never,
      transitioner as never,
    );
    const stateBinding = { readStateId: (target: Item) => target.stateId, writeStateId };
    const runState = { stateId: stateBinding.readStateId(invoice) };

    return automationRulesEngineRun<Item>({
      entityType: ENTITY_TYPE,
      item: invoice,
      rules,
      options: runOptions,
      findField: (code) => fields.find((field) => field.code === code),
      findOperator: (code) =>
        code === 'EQUALS' ? { evaluate: automationRulesEngineEquals } : undefined,
      findAction: (code) =>
        code === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE
          ? {
              execute: (context) =>
                moveToState.main({
                  entityType: ENTITY_TYPE,
                  item: invoice,
                  parameters: context.parameters,
                  options: context.options,
                  stateBinding,
                  runState,
                }),
            }
          : undefined,
      runInSavepoint: (callback) => callback(runOptions),
    });
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    reader.findStateByCode.mockResolvedValue({ id: STATE_IN_REVIEW, code: 'IN_REVIEW' });
    transitioner.transition.mockResolvedValue(undefined);
    writeStateId.mockResolvedValue(undefined);
    positionsMain.mockResolvedValue([
      { id: 'position-1' },
      { id: 'position-2' },
      { id: 'position-3' },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
        {
          provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER,
          useValue: { listActiveOptions: vi.fn().mockResolvedValue([]) },
        },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: { readByKey: vi.fn() } },
        {
          provide: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
          useValue: { main: positionsMain },
        },
      ],
    }).compile();

    fields = moduleRef
      .get(BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService)
      .fields({
        header: [customDefinition('agencyCode')],
        line: [customDefinition('locator')],
      } as never);
  });

  const expectNoMove = () => {
    expect(reader.findStateByCode).not.toHaveBeenCalled();
    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(writeStateId).not.toHaveBeenCalled();
  };

  const expectMovedToInReview = () => {
    expect(transitioner.transition).toHaveBeenCalledTimes(1);
    expect(transitioner.transition).toHaveBeenCalledWith(
      ENTITY_TYPE,
      'invoice-1',
      STATE_EXTRACTED,
      STATE_IN_REVIEW,
      true,
      null,
      runOptions,
    );
    expect(writeStateId).toHaveBeenCalledWith('invoice-1', STATE_IN_REVIEW, runOptions);
  };

  const lineRead = (positionNumber: number, isDiscrepant: boolean) =>
    discrepantRead({
      scope: Scope.LINE,
      origin: Origin.CUSTOM,
      code: 'locator',
      positionId: `position-${positionNumber}`,
      positionNumber,
      isDiscrepant,
    });
  // Line 2 of 3 is the only discrepant one.
  const secondOfThreeDiscrepant = [lineRead(1, false), lineRead(2, true), lineRead(3, false)];
  const noLineDiscrepant = [lineRead(1, false), lineRead(2, false), lineRead(3, false)];

  describe('with a rule on ANOTHER field', () => {
    it('(a) does not move the invoice when only a line read is discrepant', async () => {
      const result = await run(
        [moveToInReviewWhen('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', 'true')],
        item(secondOfThreeDiscrepant),
      );

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0]).toMatchObject({ fact: false });
      expectNoMove();
    });
  });

  describe('with DISCREPANCY_LINE_CF_locator EQUALS true -> MOVE_TO_STATE IN_REVIEW', () => {
    const rules = [moveToInReviewWhen('DISCREPANCY_LINE_CF_locator', 'true')];

    it('(b) moves the invoice to IN_REVIEW when line 2 of 3 is discrepant', async () => {
      const result = await run(rules, item(secondOfThreeDiscrepant));

      expect(result.rules[0].isMatched).toBe(true);
      expect(result.rules[0].conditions[0]).toMatchObject({ fact: [false, true, false] });
      expect(result.rules[0].actions[0]).toMatchObject({ status: 'succeeded' });
      expectMovedToInReview();
    });

    it('(c) does not move it when no line is discrepant', async () => {
      const result = await run(rules, item(noLineDiscrepant));

      expect(result.rules[0].isMatched).toBe(false);
      expectNoMove();
    });

    it('(d) does not move it in a later evaluation without step 2 reads', async () => {
      const result = await run(rules, item(null));

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0]).toMatchObject({
        outcome: 'not-held',
        fact: [false, false, false],
      });
      expectNoMove();
    });
  });

  describe('with DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true (FIXED header field)', () => {
    const rules = [moveToInReviewWhen('DISCREPANCY_SUPPLIER_INVOICE_NUMBER', 'true')];

    it('(e) moves the invoice to IN_REVIEW when the header read is discrepant', async () => {
      const result = await run(rules, item([discrepantRead({})]));

      expect(result.rules[0].isMatched).toBe(true);
      expectMovedToInReview();
    });

    it('(f) does not move it without step 2 reads, the fact being false', async () => {
      const result = await run(rules, item(null));

      expect(result.rules[0].isMatched).toBe(false);
      expect(result.rules[0].conditions[0]).toMatchObject({ outcome: 'not-held', fact: false });
      expectNoMove();
    });
  });

  describe('with DISCREPANCY_LINE_CF_locator EQUALS false', () => {
    it('(g) holds with line 2 of 3 discrepant, because lines 1 and 3 are not (per-line semantics)', async () => {
      const result = await run(
        [moveToInReviewWhen('DISCREPANCY_LINE_CF_locator', 'false')],
        item(secondOfThreeDiscrepant),
      );

      expect(result.rules[0].isMatched).toBe(true);
      expectMovedToInReview();
    });
  });
});
