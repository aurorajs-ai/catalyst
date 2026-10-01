import {
  AutomationDeleteRulesEngineActionByIdService,
  AutomationGetRulesEngineActionsService,
} from '@app/automation/rules-engine-action/index.js';
import {
  AutomationDeleteRulesEngineConditionByIdService,
  AutomationGetRulesEngineConditionsService,
} from '@app/automation/rules-engine-condition/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineRuleByIdService } from '../find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationDeleteRulesEngineRuleByIdHandler } from './automation-delete-rules-engine-rule-by-id.handler.js';
import { AutomationDeleteRulesEngineRuleByIdService } from './automation-delete-rules-engine-rule-by-id.service.js';

/**
 * Cascade of the rule delete-by-id handler (specs/rules-engine: "Deleting a rule removes its
 * children"). The YAML has no cascade option and the children's foreign keys would reject the
 * generated delete, so the handler removes them first, all inside one transaction.
 */
describe('AutomationDeleteRulesEngineRuleByIdHandler', () => {
  const RULE_ID = '11111111-1111-4111-8111-111111111111';
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const txHandlerMeta = { ...handlerMeta, repositoryOptions: { auditing: null, transaction: tx } };

  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const getConditionsService = { main: vi.fn() };
  const getActionsService = { main: vi.fn() };
  const deleteConditionByIdService = { main: vi.fn() };
  const deleteActionByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  const rule = { id: RULE_ID, name: 'Rule 1' };

  let handler: AutomationDeleteRulesEngineRuleByIdHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(rule);
    getConditionsService.main.mockResolvedValue([{ id: 'c1' }, { id: 'c2' }]);
    getActionsService.main.mockResolvedValue([{ id: 'a1' }]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationDeleteRulesEngineRuleByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: AutomationDeleteRulesEngineRuleByIdService, useValue: deleteByIdService },
        { provide: AutomationFindRulesEngineRuleByIdService, useValue: findByIdService },
        { provide: AutomationGetRulesEngineConditionsService, useValue: getConditionsService },
        { provide: AutomationGetRulesEngineActionsService, useValue: getActionsService },
        {
          provide: AutomationDeleteRulesEngineConditionByIdService,
          useValue: deleteConditionByIdService,
        },
        {
          provide: AutomationDeleteRulesEngineActionByIdService,
          useValue: deleteActionByIdService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(AutomationDeleteRulesEngineRuleByIdHandler);
  });

  it('throws NotFoundException and deletes nothing when the rule does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(RULE_ID, undefined, handlerMeta)).rejects.toThrow(NotFoundException);

    expect(db.transaction).not.toHaveBeenCalled();
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes the conditions and the actions of the rule, then the rule, all with the same transaction', async () => {
    const order: string[] = [];
    deleteConditionByIdService.main.mockImplementation(async (id: string) => {
      order.push(`condition:${id}`);
    });
    deleteActionByIdService.main.mockImplementation(async (id: string) => {
      order.push(`action:${id}`);
    });
    deleteByIdService.main.mockImplementation(async (id: string) => {
      order.push(`rule:${id}`);
    });

    const result = await handler.main(RULE_ID, undefined, handlerMeta);

    expect(db.transaction).toHaveBeenCalledOnce();
    expect(getConditionsService.main).toHaveBeenCalledWith(
      { where: { ruleId: { eq: RULE_ID } } },
      {},
      txHandlerMeta,
    );
    expect(getActionsService.main).toHaveBeenCalledWith(
      { where: { ruleId: { eq: RULE_ID } } },
      {},
      txHandlerMeta,
    );
    expect(deleteConditionByIdService.main).toHaveBeenCalledWith('c1', undefined, txHandlerMeta);
    expect(deleteConditionByIdService.main).toHaveBeenCalledWith('c2', undefined, txHandlerMeta);
    expect(deleteActionByIdService.main).toHaveBeenCalledWith('a1', undefined, txHandlerMeta);
    expect(deleteByIdService.main).toHaveBeenCalledWith(RULE_ID, undefined, txHandlerMeta);
    expect(order).toEqual(['condition:c1', 'condition:c2', 'action:a1', `rule:${RULE_ID}`]);
    expect(result).toEqual(rule);
  });

  it('does not delete the rule when deleting a child fails', async () => {
    deleteActionByIdService.main.mockRejectedValue(new Error('boom'));

    await expect(handler.main(RULE_ID, undefined, handlerMeta)).rejects.toThrow('boom');

    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });
});
