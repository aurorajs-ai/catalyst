import { AutomationFindRulesEngineActionTypeByIdService } from '@app/automation/rules-engine-action-type/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineActionByIdService } from '../find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationCreateRulesEngineActionHandler } from './automation-create-rules-engine-action.handler.js';
import { AutomationCreateRulesEngineActionService } from './automation-create-rules-engine-action.service.js';

/**
 * Save-time guard of the action create handler (specs/rules-engine: "Conditions and actions stay
 * inside their rule's entity"). The generated handler carries none.
 */
describe('AutomationCreateRulesEngineActionHandler', () => {
  const ACTION_ID = '11111111-1111-4111-8111-111111111111';
  const RULE_ID = '22222222-2222-4222-8222-222222222222';
  const ACTION_TYPE_ID = '33333333-3333-4333-8333-333333333333';
  const ENTITY_ID = '55555555-5555-4555-8555-555555555555';
  const OTHER_ENTITY_ID = '66666666-6666-4666-8666-666666666666';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const ruleFindByIdService = { main: vi.fn() };
  const actionTypeFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const payload = { id: ACTION_ID, ruleId: RULE_ID, actionTypeId: ACTION_TYPE_ID, sort: 0 };

  let handler: AutomationCreateRulesEngineActionHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    ruleFindByIdService.main.mockResolvedValue({ id: RULE_ID, entityId: ENTITY_ID });
    actionTypeFindByIdService.main.mockResolvedValue({
      id: ACTION_TYPE_ID,
      entityId: ENTITY_ID,
    });
    findByIdService.main.mockResolvedValue({ id: ACTION_ID });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationCreateRulesEngineActionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationCreateRulesEngineActionService, useValue: createService },
        { provide: AutomationFindRulesEngineActionByIdService, useValue: findByIdService },
        { provide: AutomationFindRulesEngineRuleByIdService, useValue: ruleFindByIdService },
        {
          provide: AutomationFindRulesEngineActionTypeByIdService,
          useValue: actionTypeFindByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(AutomationCreateRulesEngineActionHandler);
  });

  it('rejects an action type that belongs to another entity than the rule', async () => {
    actionTypeFindByIdService.main.mockResolvedValue({
      id: ACTION_TYPE_ID,
      entityId: OTHER_ENTITY_ID,
    });

    const error = await handler.main(payload, handlerMeta).then(
      () => null,
      (thrown: unknown) => thrown as BadRequestException,
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error?.getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.rulesEngineActionTypeForeign',
      params: { actionTypeId: ACTION_TYPE_ID, ruleId: RULE_ID },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('delegates a valid action to the service and returns the persisted row', async () => {
    const result = await handler.main(payload, handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
    expect(result).toEqual({ id: ACTION_ID });
  });
});
