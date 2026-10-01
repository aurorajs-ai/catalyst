import { AutomationFindRulesEngineActionTypeByIdService } from '@app/automation/rules-engine-action-type/index.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineActionByIdService } from '../find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationUpdateRulesEngineActionByIdHandler } from './automation-update-rules-engine-action-by-id.handler.js';
import { AutomationUpdateRulesEngineActionByIdService } from './automation-update-rules-engine-action-by-id.service.js';

/**
 * Save-time guard of the action update-by-id handler: the action type must belong to the entity of
 * the action's own rule, and an echoed unchanged type is accepted.
 */
describe('AutomationUpdateRulesEngineActionByIdHandler', () => {
  const ACTION_ID = '11111111-1111-4111-8111-111111111111';
  const RULE_ID = '22222222-2222-4222-8222-222222222222';
  const ACTION_TYPE_ID = '33333333-3333-4333-8333-333333333333';
  const OTHER_ACTION_TYPE_ID = '77777777-7777-4777-8777-777777777777';
  const ENTITY_ID = '55555555-5555-4555-8555-555555555555';
  const OTHER_ENTITY_ID = '66666666-6666-4666-8666-666666666666';

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const ruleFindByIdService = { main: vi.fn() };
  const actionTypeFindByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  const persisted = {
    id: ACTION_ID,
    ruleId: RULE_ID,
    actionTypeId: ACTION_TYPE_ID,
    parameters: { stateCode: 'READY' },
    sort: 0,
  };

  let handler: AutomationUpdateRulesEngineActionByIdHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ ...persisted });
    ruleFindByIdService.main.mockResolvedValue({ id: RULE_ID, entityId: ENTITY_ID });
    actionTypeFindByIdService.main.mockImplementation(async (id: string) => ({
      id,
      entityId: id === OTHER_ACTION_TYPE_ID ? OTHER_ENTITY_ID : ENTITY_ID,
    }));

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationUpdateRulesEngineActionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationUpdateRulesEngineActionByIdService, useValue: updateByIdService },
        { provide: AutomationFindRulesEngineActionByIdService, useValue: findByIdService },
        { provide: AutomationFindRulesEngineRuleByIdService, useValue: ruleFindByIdService },
        {
          provide: AutomationFindRulesEngineActionTypeByIdService,
          useValue: actionTypeFindByIdService,
        },
      ],
    }).compile();

    handler = moduleRef.get(AutomationUpdateRulesEngineActionByIdHandler);
  });

  it('throws NotFoundException when the action does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: ACTION_ID, sort: 1 }, undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('rejects an action type that belongs to another entity than the rule', async () => {
    const error = await handler
      .main({ id: ACTION_ID, actionTypeId: OTHER_ACTION_TYPE_ID }, undefined, handlerMeta)
      .then(
        () => null,
        (thrown: unknown) => thrown as BadRequestException,
      );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error?.getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.rulesEngineActionTypeForeign',
      params: { actionTypeId: OTHER_ACTION_TYPE_ID, ruleId: RULE_ID },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('delegates only the changed fields (Obj.diffAtomic delta) of a valid update', async () => {
    await handler.main(
      { id: ACTION_ID, actionTypeId: ACTION_TYPE_ID, sort: 3 },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: ACTION_ID, sort: 3 },
      undefined,
      handlerMeta,
    );
  });
});
