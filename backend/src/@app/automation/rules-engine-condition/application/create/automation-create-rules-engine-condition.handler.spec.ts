import { AutomationFindRulesEngineFieldByIdService } from '@app/automation/rules-engine-field/index.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineConditionByIdService } from '../find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationCreateRulesEngineConditionHandler } from './automation-create-rules-engine-condition.handler.js';
import { AutomationCreateRulesEngineConditionService } from './automation-create-rules-engine-condition.service.js';

/**
 * Save-time guards of the condition create handler (specs/rules-engine: "Conditions and actions
 * stay inside their rule's entity"). The generated handler carries none of them.
 */
describe('AutomationCreateRulesEngineConditionHandler', () => {
  const CONDITION_ID = '11111111-1111-4111-8111-111111111111';
  const RULE_ID = '22222222-2222-4222-8222-222222222222';
  const FIELD_ID = '33333333-3333-4333-8333-333333333333';
  const OPERATOR_ID = '44444444-4444-4444-8444-444444444444';
  const ENTITY_ID = '55555555-5555-4555-8555-555555555555';
  const OTHER_ENTITY_ID = '66666666-6666-4666-8666-666666666666';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const ruleFindByIdService = { main: vi.fn() };
  const fieldFindByIdService = { main: vi.fn() };
  const operatorFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  let handler: AutomationCreateRulesEngineConditionHandler;

  const payload = (value?: string | null, values?: string[] | null) => ({
    id: CONDITION_ID,
    ruleId: RULE_ID,
    fieldId: FIELD_ID,
    operatorId: OPERATOR_ID,
    ...(value === undefined ? {} : { value }),
    ...(values === undefined ? {} : { values }),
  });

  const bodyOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (thrown: unknown) => thrown as BadRequestException,
    );
    expect(error).toBeInstanceOf(BadRequestException);
    return error?.getResponse();
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    ruleFindByIdService.main.mockResolvedValue({ id: RULE_ID, entityId: ENTITY_ID });
    fieldFindByIdService.main.mockResolvedValue({ id: FIELD_ID, entityId: ENTITY_ID });
    operatorFindByIdService.main.mockResolvedValue({
      id: OPERATOR_ID,
      code: 'EQUALS',
      valueKind: 'SINGLE',
    });
    findByIdService.main.mockResolvedValue({ id: CONDITION_ID });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationCreateRulesEngineConditionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationCreateRulesEngineConditionService, useValue: createService },
        { provide: AutomationFindRulesEngineConditionByIdService, useValue: findByIdService },
        { provide: AutomationFindRulesEngineRuleByIdService, useValue: ruleFindByIdService },
        { provide: AutomationFindRulesEngineFieldByIdService, useValue: fieldFindByIdService },
        {
          provide: AutomationFindRulesEngineOperatorByIdService,
          useValue: operatorFindByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(AutomationCreateRulesEngineConditionHandler);
  });

  it('rejects a field that belongs to another entity than the rule', async () => {
    fieldFindByIdService.main.mockResolvedValue({ id: FIELD_ID, entityId: OTHER_ENTITY_ID });

    const body = await bodyOf(handler.main(payload('A-1'), handlerMeta));

    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.rulesEngineConditionFieldForeign',
      params: { fieldId: FIELD_ID, ruleId: RULE_ID },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it.each([undefined, null, ''])(
    'rejects a missing value (%j) for an operator that takes one',
    async (value) => {
      const body = await bodyOf(handler.main(payload(value), handlerMeta));

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineConditionValueRequired',
        params: { operatorCode: 'EQUALS' },
      });
      expect(createService.main).not.toHaveBeenCalled();
    },
  );

  describe('operator that takes no value', () => {
    beforeEach(() => {
      operatorFindByIdService.main.mockResolvedValue({
        id: OPERATOR_ID,
        code: 'EXISTS',
        valueKind: 'NONE',
      });
    });

    it('rejects a value', async () => {
      const body = await bodyOf(handler.main(payload('x'), handlerMeta));

      expect(body).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineConditionValueForbidden',
        params: { operatorCode: 'EXISTS' },
      });
      expect(createService.main).not.toHaveBeenCalled();
    });

    it.each([undefined, null, ''])('accepts an absent value (%j)', async (value) => {
      await handler.main(payload(value), handlerMeta);

      expect(createService.main).toHaveBeenCalledOnce();
    });
  });

  it('rejects a list of values for an operator that takes a single value', async () => {
    const body = await bodyOf(handler.main(payload('A-1', ['A-1']), handlerMeta));

    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.rulesEngineConditionValuesForbidden',
      params: { operatorCode: 'EQUALS' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  describe('operator that takes a list of values', () => {
    beforeEach(() => {
      operatorFindByIdService.main.mockResolvedValue({
        id: OPERATOR_ID,
        code: 'IN',
        valueKind: 'LIST',
      });
    });

    it.each([{ values: undefined }, { values: null }, { values: [] }])(
      'rejects a missing list (%j)',
      async ({ values }) => {
        const body = await bodyOf(handler.main(payload(undefined, values), handlerMeta));

        expect(body).toMatchObject({
          statusCode: 400,
          translation: 'automation.error.rulesEngineConditionValuesRequired',
          params: { operatorCode: 'IN' },
        });
        expect(createService.main).not.toHaveBeenCalled();
      },
    );

    it('rejects a single value', async () => {
      const body = await bodyOf(handler.main(payload('A-1', ['A-1']), handlerMeta));

      expect(body).toMatchObject({
        translation: 'automation.error.rulesEngineConditionValueForbidden',
        params: { operatorCode: 'IN' },
      });
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('accepts a list with at least one element', async () => {
      await handler.main(payload(undefined, ['A-1', 'A-2']), handlerMeta);

      expect(createService.main).toHaveBeenCalledOnce();
    });
  });

  it('delegates a valid condition to the service and returns the persisted row', async () => {
    const result = await handler.main(payload('A-1'), handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(payload('A-1'), handlerMeta);
    expect(result).toEqual({ id: CONDITION_ID });
  });
});
