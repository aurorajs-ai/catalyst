import { GapFinderCreateAiUsageHandler } from '@app/gap-finder/ai-usage';
import { Test } from '@nestjs/testing';
import { z } from 'zod';
import { BudgetExceededError, LlmDownError, LlmInvalidJsonError } from '../domain/errors';
import { GAP_FINDER_LLM_TRANSPORT } from '../domain/ports';
import { BudgetCheckService } from './budget-check.service';
import { BudgetedLlmProviderService } from './budgeted-llm-provider.service';
import { CostCalculatorService } from './cost-calculator.service';
import { ResolveTaskConfigService } from './resolve-task-config.service';

describe('BudgetedLlmProviderService', () => {
  let service: BudgetedLlmProviderService;
  const anthropicTransport = {
    providerId: 'anthropic',
    capabilities: { jsonMode: true, webSearch: false, promptCache: false, batch: false },
    invoke: jest.fn(),
  };
  const openaiTransport = {
    providerId: 'openai',
    capabilities: { jsonMode: true, webSearch: false, promptCache: false, batch: false },
    invoke: jest.fn(),
  };
  const resolveTaskConfig = { resolve: jest.fn() };
  const budgetCheck = { checkBudget: jest.fn() };
  const costCalculator = { computeCost: jest.fn() };
  const createAiUsageHandler = { main: jest.fn() };

  const baseRequest = {
    task: 'peer-curation',
    messages: [{ role: 'user' as const, content: 'hi' }],
    promptVersion: 'peer-curation@2026-07-15',
    studyRunId: 'run-1',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resolveTaskConfig.resolve.mockResolvedValue({
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      params: null,
      fallback: null,
    });
    budgetCheck.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 0,
      budgetUsd: 100,
    });
    costCalculator.computeCost.mockResolvedValue(0.001);
    anthropicTransport.invoke.mockResolvedValue({
      text: '{}',
      usage: { inputTokens: 10, outputTokens: 5 },
      model: 'claude-sonnet-4-5',
      stopReason: 'end_turn',
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BudgetedLlmProviderService,
        { provide: GAP_FINDER_LLM_TRANSPORT, useValue: [anthropicTransport, openaiTransport] },
        { provide: ResolveTaskConfigService, useValue: resolveTaskConfig },
        { provide: BudgetCheckService, useValue: budgetCheck },
        { provide: CostCalculatorService, useValue: costCalculator },
        { provide: GapFinderCreateAiUsageHandler, useValue: createAiUsageHandler },
      ],
    }).compile();

    service = moduleRef.get(BudgetedLlmProviderService);
  });

  it('resolves task config and dispatches to the transport matching ai_task_config.provider', async () => {
    await service.complete(baseRequest);

    expect(resolveTaskConfig.resolve).toHaveBeenCalledWith('peer-curation');
    expect(anthropicTransport.invoke).toHaveBeenCalled();
    expect(openaiTransport.invoke).not.toHaveBeenCalled();
  });

  it('blocks a non-critical task at/over budget with BudgetExceededError, never calling the provider or writing ai_usage', async () => {
    budgetCheck.checkBudget.mockResolvedValue({
      exceeded: true,
      monthToDateUsd: 100,
      budgetUsd: 100,
    });

    await expect(service.complete(baseRequest)).rejects.toThrow(BudgetExceededError);

    expect(anthropicTransport.invoke).not.toHaveBeenCalled();
    expect(createAiUsageHandler.main).not.toHaveBeenCalled();
  });

  it('executes and records ai_usage for a successful call', async () => {
    await service.complete(baseRequest);

    expect(createAiUsageHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'anthropic',
        model: 'claude-sonnet-4-5',
        task: 'peer-curation',
        inputTokens: 10,
        outputTokens: 5,
        costUsd: 0.001,
        studyRunId: 'run-1',
        promptVersion: 'peer-curation@2026-07-15',
      }),
      undefined,
    );
  });

  it('F2 fix: passes BOTH the echoed model (SDK response) and the configured alias (ai_task_config) to CostCalculatorService.computeCost, but persists ai_usage.model as the ECHOED model', async () => {
    anthropicTransport.invoke.mockResolvedValue({
      text: '{}',
      usage: { inputTokens: 10, outputTokens: 5 },
      model: 'claude-sonnet-4-5-20250929', // SDK echoes a dated snapshot, not the configured alias
      stopReason: 'end_turn',
    });

    await service.complete(baseRequest);

    expect(costCalculator.computeCost).toHaveBeenCalledWith(
      'anthropic',
      'claude-sonnet-4-5-20250929',
      'claude-sonnet-4-5',
      { inputTokens: 10, outputTokens: 5 },
      expect.any(Date),
    );
    expect(createAiUsageHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'anthropic', model: 'claude-sonnet-4-5-20250929' }),
      undefined,
    );
  });

  it('completeJson validates JSON with the zod schema and returns data', async () => {
    anthropicTransport.invoke.mockResolvedValue({
      text: '{"ok":true}',
      usage: { inputTokens: 10, outputTokens: 5 },
      model: 'claude-sonnet-4-5',
    });
    const schema = z.object({ ok: z.boolean() });

    const result = await service.completeJson(baseRequest, schema);

    expect(result.data).toEqual({ ok: true });
    expect(createAiUsageHandler.main).toHaveBeenCalled();
  });

  it('records ai_usage THEN throws LlmInvalidJsonError when the JSON is invalid (tokens were spent)', async () => {
    anthropicTransport.invoke.mockResolvedValue({
      text: 'not json',
      usage: { inputTokens: 10, outputTokens: 5 },
      model: 'claude-sonnet-4-5',
    });
    const schema = z.object({ ok: z.boolean() });

    await expect(service.completeJson(baseRequest, schema)).rejects.toThrow(LlmInvalidJsonError);

    expect(createAiUsageHandler.main).toHaveBeenCalled();
  });

  it('retries once with the fallback provider/model when the primary throws LlmDownError', async () => {
    resolveTaskConfig.resolve.mockResolvedValue({
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      params: null,
      fallback: { provider: 'openai', model: 'gpt-5' },
    });
    anthropicTransport.invoke.mockRejectedValue(new LlmDownError('anthropic'));
    openaiTransport.invoke.mockResolvedValue({
      text: '{}',
      usage: { inputTokens: 3, outputTokens: 4 },
      model: 'gpt-5',
    });

    const result = await service.complete(baseRequest);

    expect(openaiTransport.invoke).toHaveBeenCalled();
    expect(result.providerId).toBe('openai');
    expect(createAiUsageHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'openai', model: 'gpt-5' }),
      undefined,
    );
  });

  it('propagates the error and writes no ai_usage row when there is no fallback and the primary fails', async () => {
    anthropicTransport.invoke.mockRejectedValue(new LlmDownError('anthropic'));

    await expect(service.complete(baseRequest)).rejects.toThrow(LlmDownError);
    expect(createAiUsageHandler.main).not.toHaveBeenCalled();
  });

  describe('F5 fix — defensive accounting on the success path (tokens spent, accounting must not crash the caller)', () => {
    it('costCalculator.computeCost throwing degrades to costUsd:null (still records ai_usage, still returns the response)', async () => {
      costCalculator.computeCost.mockRejectedValue(new Error('ai_price lookup: DB connection lost'));

      const result = await service.complete(baseRequest);

      expect(result.costUsd).toBeNull();
      expect(createAiUsageHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({ costUsd: null }),
        undefined,
      );
    });

    it('createAiUsageHandler.main throwing does NOT fail the caller — the response is still returned', async () => {
      createAiUsageHandler.main.mockRejectedValue(new Error('ai_usage insert failed'));

      await expect(service.complete(baseRequest)).resolves.toMatchObject({
        providerId: 'anthropic',
        model: 'claude-sonnet-4-5',
      });
    });
  });
});
