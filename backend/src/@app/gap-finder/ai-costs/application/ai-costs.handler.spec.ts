import { GapFinderGetAiPricesHandler } from '@app/gap-finder/ai-price';
import { BudgetCheckService } from '@app/gap-finder/ai/application/budget-check.service';
import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { GapFinderGetAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { Test } from '@nestjs/testing';
import { AiCostsHandler } from './ai-costs.handler';

describe('AiCostsHandler', () => {
  let handler: AiCostsHandler;

  const getAiUsagesHandler = { main: jest.fn() };
  const getAiTaskConfigsHandler = { main: jest.fn() };
  const getAiPricesHandler = { main: jest.fn() };
  const budgetCheckService = { checkBudget: jest.fn() };

  const now = new Date('2026-07-15T12:00:00.000Z');

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AiCostsHandler,
        { provide: GapFinderGetAiUsagesHandler, useValue: getAiUsagesHandler },
        { provide: GapFinderGetAiTaskConfigsHandler, useValue: getAiTaskConfigsHandler },
        { provide: GapFinderGetAiPricesHandler, useValue: getAiPricesHandler },
        { provide: BudgetCheckService, useValue: budgetCheckService },
      ],
    }).compile();

    handler = moduleRef.get(AiCostsHandler);

    getAiUsagesHandler.main.mockResolvedValue([]);
    getAiTaskConfigsHandler.main.mockResolvedValue([]);
    getAiPricesHandler.main.mockResolvedValue([]);
    budgetCheckService.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 0,
      budgetUsd: null,
    });
  });

  it('bounds the ai_usage read to the AI_COSTS_MONTHS_WINDOW (6-month) UTC window', async () => {
    await handler.main(now);

    expect(getAiUsagesHandler.main).toHaveBeenCalledTimes(1);
    const [query] = getAiUsagesHandler.main.mock.calls[0];
    expect(query.where.calledAt.gte).toBe('2026-02-01T00:00:00.000Z');
  });

  it('ALSO bounds the ai_usage read with an upper bound (F4 fix) — consistent with BudgetCheckService half-open interval, so a future-dated row can never leak into the current-month bucket', async () => {
    await handler.main(now);

    const [query] = getAiUsagesHandler.main.mock.calls[0];
    expect(query.where.calledAt.lt).toBe('2026-08-01T00:00:00.000Z');
  });

  it('calls BudgetCheckService.checkBudget ONCE with the SAME `now`, and uses its monthToDateUsd/budgetUsd directly (single source of truth)', async () => {
    budgetCheckService.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 42.5,
      budgetUsd: 100,
    });

    const result = await handler.main(now);

    expect(budgetCheckService.checkBudget).toHaveBeenCalledTimes(1);
    expect(budgetCheckService.checkBudget).toHaveBeenCalledWith(now, undefined);
    expect(result.budget.monthToDateUsd).toBe(42.5);
    expect(result.budget.budgetUsd).toBe(100);
  });

  it('rounds monthToDateUsd to 2 decimals at the HANDLER boundary (F3 fix) — BudgetCheckService itself stays unrounded (it feeds the middleware hard cap, out of scope here)', async () => {
    budgetCheckService.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 10.004999,
      budgetUsd: 100,
    });

    const result = await handler.main(now);

    expect(result.budget.monthToDateUsd).toBe(10);
  });

  it('computes meanCostPerStudyUsd from the ROUNDED monthToDateUsd, not the raw value — consistent with the previous-month mean, which computeMonthSpend already rounds before dividing (F3/W4 asymmetry fix)', async () => {
    budgetCheckService.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 0.006,
      budgetUsd: 100,
    });
    getAiUsagesHandler.main.mockResolvedValue([
      { calledAt: '2026-07-05T00:00:00.000Z', provider: 'anthropic', task: 'x', costUsd: '0.003', studyRunId: 'run-1' },
      { calledAt: '2026-07-06T00:00:00.000Z', provider: 'anthropic', task: 'x', costUsd: '0.003', studyRunId: 'run-2' },
    ]);

    const result = await handler.main(now);

    // Pre-fix: computeMeanCostPerStudy(0.006 raw, 2 distinct runs) -> roundToScale(0.003, 2) -> 0.
    // Post-fix: computeMeanCostPerStudy(0.01 rounded, 2 distinct runs) -> roundToScale(0.005, 2) -> 0.01.
    expect(result.budget.monthToDateUsd).toBe(0.01);
    expect(result.meanCostPerStudyUsd).toBe(0.01);
  });

  it('propagates budgetUsd: null as "unconfigured" — never coerced to 0', async () => {
    budgetCheckService.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 10,
      budgetUsd: null,
    });

    const result = await handler.main(now);

    expect(result.budget.budgetUsd).toBeNull();
  });

  it('assembles the full result via the pure aggregators: monthly buckets, mean+delta, per-task breakdown, available models', async () => {
    getAiUsagesHandler.main.mockResolvedValue([
      { calledAt: '2026-07-05T00:00:00.000Z', provider: 'anthropic', task: 'narrative', costUsd: '10.000000', studyRunId: 'run-1' },
      { calledAt: '2026-06-05T00:00:00.000Z', provider: 'anthropic', task: 'narrative', costUsd: '5.000000', studyRunId: 'run-0' },
    ]);
    getAiTaskConfigsHandler.main.mockResolvedValue([
      { id: 'cfg-1', task: 'narrative', provider: 'anthropic', model: 'claude-sonnet-4-5' },
    ]);
    getAiPricesHandler.main.mockResolvedValue([{ provider: 'anthropic', model: 'claude-sonnet-4-5' }]);
    budgetCheckService.checkBudget.mockResolvedValue({
      exceeded: false,
      monthToDateUsd: 10,
      budgetUsd: 100,
    });

    const result = await handler.main(now);

    expect(result.meanCostPerStudyUsd).toBe(10); // 10 / 1 distinct studyRunId this month
    expect(result.meanCostPerStudyDeltaUsd).toBe(5); // this month (10) - previous month (5/1=5)
    expect(result.tasks).toEqual([
      {
        id: 'cfg-1',
        task: 'narrative',
        provider: 'anthropic',
        model: 'claude-sonnet-4-5',
        monthCostUsd: 10,
        unitCostUsd: 10,
        unpricedCalls: 0,
      },
    ]);
    expect(result.availableModels).toEqual([{ provider: 'anthropic', model: 'claude-sonnet-4-5' }]);
    expect(result.totalCalls).toBe(2);
    expect(
      result.monthlyProviderCosts.find((b) => b.month === '2026-07-01T00:00:00.000Z' && b.provider === 'anthropic')
        ?.costUsd,
    ).toBe(10);
  });

  it('an entirely empty layer (no usage rows) yields real zeros/nulls, never fabricated data', async () => {
    const result = await handler.main(now);

    expect(result.totalCalls).toBe(0);
    expect(result.meanCostPerStudyUsd).toBeNull();
    expect(result.meanCostPerStudyDeltaUsd).toBeNull();
    expect(result.tasks).toEqual([]);
    expect(result.monthlyProviderCosts).toEqual([]);
    expect(result.availableModels).toEqual([]);
    expect(result.budget).toEqual({ monthToDateUsd: 0, budgetUsd: null, unpricedCalls: 0 });
  });
});
