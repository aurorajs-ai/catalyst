import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineActionResult,
  AutomationRulesEngineEvaluationResult,
  AutomationRulesEngineRuleResult,
} from '@bridges/automation/rules-engine/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService } from './business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService', () => {
  const createService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService;

  const action = (
    overrides: Partial<AutomationRulesEngineActionResult> = {},
  ): AutomationRulesEngineActionResult => ({
    actionId: 'action-1',
    actionTypeCode: 'MOVE_TO_STATE',
    sort: 1,
    parameters: { stateId: 'state-1' },
    status: 'succeeded',
    output: { movedTo: 'IN_REVIEW' },
    ...overrides,
  });

  const rule = (
    overrides: Partial<AutomationRulesEngineRuleResult> = {},
  ): AutomationRulesEngineRuleResult => ({
    ruleId: 'rule-1',
    ruleName: 'Send to review',
    priority: 10,
    isMatched: true,
    conditions: [],
    actions: [action()],
    ...overrides,
  });

  const evaluation = (
    rules: AutomationRulesEngineRuleResult[],
  ): AutomationRulesEngineEvaluationResult => ({
    entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader',
    itemId: 'invoice-1',
    rules,
    stoppedAtRuleId: null,
  });

  const payloadOf = (call: number) => createService.main.mock.calls[call][0];

  beforeEach(async () => {
    vi.clearAllMocks();
    createService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService,
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService);
  });

  it('writes one RULE_ACTION row per executed action, rule by rule, in execution order', async () => {
    await service.main(
      evaluation([
        rule({
          ruleId: 'rule-1',
          actions: [
            action({ actionId: 'a-1', sort: 1 }),
            action({ actionId: 'a-2', sort: 2, actionTypeCode: 'SEND_NOTICE' }),
          ],
        }),
        rule({ ruleId: 'rule-2', priority: 20, actions: [action({ actionId: 'a-3', sort: 1 })] }),
      ]),
      'account-1',
    );

    expect(createService.main).toHaveBeenCalledTimes(3);
    expect([0, 1, 2].map((call) => payloadOf(call).detail.actionId)).toEqual(['a-1', 'a-2', 'a-3']);
    expect([0, 1, 2].map((call) => payloadOf(call).detail.ruleId)).toEqual([
      'rule-1',
      'rule-1',
      'rule-2',
    ]);
    for (const call of [0, 1, 2]) {
      expect(payloadOf(call)).toMatchObject({
        purchaseInvoiceHeaderId: 'invoice-1',
        eventType: 'RULE_ACTION',
        accountId: 'account-1',
      });
    }
  });

  it('keeps the rule, the action, its parameters and its result in the detail', async () => {
    await service.main(
      evaluation([
        rule({
          ruleId: 'rule-9',
          ruleName: 'Hold small invoices',
          priority: 5,
          actions: [
            action({
              actionId: 'a-9',
              actionTypeCode: 'MOVE_TO_STATE',
              sort: 3,
              parameters: { stateCode: 'HELD', days: 2 },
              status: 'succeeded',
              output: { from: 'RECEIVED', to: 'HELD' },
            }),
          ],
        }),
      ]),
      null,
    );

    expect(payloadOf(0).detail).toEqual({
      ruleId: 'rule-9',
      ruleName: 'Hold small invoices',
      priority: 5,
      actionId: 'a-9',
      actionTypeCode: 'MOVE_TO_STATE',
      sort: 3,
      parameters: { stateCode: 'HELD', days: 2 },
      status: 'succeeded',
      output: { from: 'RECEIVED', to: 'HELD' },
      error: null,
    });
  });

  it('records a failed action with its error and no output', async () => {
    await service.main(
      evaluation([
        rule({
          actions: [
            action({
              status: 'failed',
              output: undefined,
              error: { code: 'ACTION_FAILED', message: 'mailbox not found' },
            }),
          ],
        }),
      ]),
      null,
    );

    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(payloadOf(0).detail).toMatchObject({
      status: 'failed',
      output: null,
      error: { code: 'ACTION_FAILED', message: 'mailbox not found' },
    });
  });

  it('records an excluded action as a RULE_ACTION with its status and its ACTION_EXCLUDED error', async () => {
    await service.main(
      evaluation([
        rule({
          actions: [
            action({
              actionTypeCode: 'APPROVE',
              status: 'excluded',
              output: undefined,
              error: {
                code: 'ACTION_EXCLUDED',
                message: 'Action "APPROVE" is excluded by "HOLD" of rule "Hold big" (rule-0)',
              },
            }),
          ],
        }),
      ]),
      null,
    );

    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(payloadOf(0).detail).toMatchObject({
      actionTypeCode: 'APPROVE',
      status: 'excluded',
      output: null,
      error: {
        code: 'ACTION_EXCLUDED',
        message: 'Action "APPROVE" is excluded by "HOLD" of rule "Hold big" (rule-0)',
      },
    });
  });

  it('records the system as the author when no account acted', async () => {
    await service.main(evaluation([rule()]), null);

    expect(payloadOf(0).accountId).toBeNull();
  });

  it('forwards the caller options, so every row is written in the caller transaction', async () => {
    const handlerMeta = {
      repositoryOptions: { transaction: { marker: 'caller-transaction' } },
    } as unknown as HandlerMeta;

    await service.main(
      evaluation([rule({ actions: [action({ actionId: 'a-1' }), action({ actionId: 'a-2' })] })]),
      null,
      handlerMeta,
    );

    expect(createService.main).toHaveBeenCalledTimes(2);
    for (const call of createService.main.mock.calls) {
      expect(call[1]).toBe(handlerMeta);
    }
  });

  it('gives every row its own id', async () => {
    await service.main(
      evaluation([rule({ actions: [action({ actionId: 'a-1' }), action({ actionId: 'a-2' })] })]),
      null,
    );

    const ids = [payloadOf(0).id, payloadOf(1).id];
    expect(ids[0]).toEqual(expect.any(String));
    expect(ids[0]).not.toBe(ids[1]);
  });

  it('writes nothing for a rule that did not match, nor for an evaluation with no rules', async () => {
    await service.main(
      evaluation([rule({ isMatched: false, actions: [] }), rule({ ruleId: 'rule-2' })]),
      null,
    );
    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(payloadOf(0).detail.ruleId).toBe('rule-2');

    createService.main.mockClear();
    await service.main(evaluation([]), null);
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('lets a failed write reach the caller, so its transaction rolls back', async () => {
    createService.main.mockRejectedValueOnce(new Error('insert failed'));

    await expect(service.main(evaluation([rule()]), null)).rejects.toThrow('insert failed');
  });
});
