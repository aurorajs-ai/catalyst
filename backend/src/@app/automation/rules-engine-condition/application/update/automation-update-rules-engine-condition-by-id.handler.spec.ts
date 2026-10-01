import { AutomationFindRulesEngineFieldByIdService } from '@app/automation/rules-engine-field/index.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineConditionByIdService } from '../find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationUpdateRulesEngineConditionByIdHandler } from './automation-update-rules-engine-condition-by-id.handler.js';
import { AutomationUpdateRulesEngineConditionByIdService } from './automation-update-rules-engine-condition-by-id.service.js';

/**
 * Save-time guards of the condition update-by-id handler. They judge the row as it WILL be after
 * the update (persisted values overlaid with the payload), so changing only the operator is checked
 * against the value already stored, and an echoed unchanged field is accepted.
 */
describe('AutomationUpdateRulesEngineConditionByIdHandler', () => {
  const CONDITION_ID = '11111111-1111-4111-8111-111111111111';
  const RULE_ID = '22222222-2222-4222-8222-222222222222';
  const FIELD_ID = '33333333-3333-4333-8333-333333333333';
  const OTHER_FIELD_ID = '77777777-7777-4777-8777-777777777777';
  const OPERATOR_ID = '44444444-4444-4444-8444-444444444444';
  const OTHER_OPERATOR_ID = '88888888-8888-4888-8888-888888888888';
  const ENTITY_ID = '55555555-5555-4555-8555-555555555555';
  const OTHER_ENTITY_ID = '66666666-6666-4666-8666-666666666666';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const ruleFindByIdService = { main: vi.fn() };
  const fieldFindByIdService = { main: vi.fn() };
  const operatorFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const equalsOperator = { id: OPERATOR_ID, code: 'EQUALS', requiresValue: true };
  const existsOperator = { id: OTHER_OPERATOR_ID, code: 'EXISTS', requiresValue: false };
  const persisted = {
    id: CONDITION_ID,
    ruleId: RULE_ID,
    fieldId: FIELD_ID,
    operatorId: OPERATOR_ID,
    value: 'A-1',
  };

  let handler: AutomationUpdateRulesEngineConditionByIdHandler;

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
    findByIdService.main.mockResolvedValue({ ...persisted });
    ruleFindByIdService.main.mockResolvedValue({ id: RULE_ID, entityId: ENTITY_ID });
    fieldFindByIdService.main.mockImplementation(async (id: string) => ({
      id,
      entityId: id === OTHER_FIELD_ID ? OTHER_ENTITY_ID : ENTITY_ID,
    }));
    operatorFindByIdService.main.mockImplementation(async (id: string) =>
      id === OTHER_OPERATOR_ID ? existsOperator : equalsOperator,
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationUpdateRulesEngineConditionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationUpdateRulesEngineConditionByIdService, useValue: updateByIdService },
        { provide: AutomationFindRulesEngineConditionByIdService, useValue: findByIdService },
        { provide: AutomationFindRulesEngineRuleByIdService, useValue: ruleFindByIdService },
        { provide: AutomationFindRulesEngineFieldByIdService, useValue: fieldFindByIdService },
        {
          provide: AutomationFindRulesEngineOperatorByIdService,
          useValue: operatorFindByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(AutomationUpdateRulesEngineConditionByIdHandler);
  });

  it('throws NotFoundException when the condition does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: CONDITION_ID, value: 'x' }, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects a field that belongs to another entity than the rule', async () => {
    const body = await bodyOf(
      handler.main({ id: CONDITION_ID, fieldId: OTHER_FIELD_ID }, undefined, handlerMeta),
    );

    expect(body).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.rulesEngineConditionFieldForeign',
      params: { fieldId: OTHER_FIELD_ID, ruleId: RULE_ID },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects clearing the value while the operator still takes one', async () => {
    const body = await bodyOf(
      handler.main({ id: CONDITION_ID, value: null }, undefined, handlerMeta),
    );

    expect(body).toMatchObject({
      translation: 'automation.error.rulesEngineConditionValueRequired',
      params: { operatorCode: 'EQUALS' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects switching to an operator with no value while the stored value remains', async () => {
    const body = await bodyOf(
      handler.main({ id: CONDITION_ID, operatorId: OTHER_OPERATOR_ID }, undefined, handlerMeta),
    );

    expect(body).toMatchObject({
      translation: 'automation.error.rulesEngineConditionValueForbidden',
      params: { operatorCode: 'EXISTS' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('accepts switching to an operator with no value when the value is cleared in the same update', async () => {
    await handler.main(
      { id: CONDITION_ID, operatorId: OTHER_OPERATOR_ID, value: null },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: CONDITION_ID, operatorId: OTHER_OPERATOR_ID, value: null },
      undefined,
      handlerMeta,
    );
  });

  it('delegates only the changed fields (Obj.diffAtomic delta) of a valid update', async () => {
    await handler.main(
      { id: CONDITION_ID, fieldId: FIELD_ID, operatorId: OPERATOR_ID, value: 'B-2' },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: CONDITION_ID, value: 'B-2' },
      undefined,
      handlerMeta,
    );
  });
});
