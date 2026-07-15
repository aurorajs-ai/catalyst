import { GapFinderGetAiPricesHandler } from '@app/gap-finder/ai-price';
import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { GapFinderGetAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { BudgetCheckService } from '@app/gap-finder/ai';
import { roundToScale, toFiniteNumber } from '@app/gap-finder/judgment/domain/evaluators';
import { GapFinderAiUsage } from '@api/graphql';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import {
  AI_COSTS_MONTHS_WINDOW,
  aggregateTaskCosts,
  AiCostsModelOption,
  bucketMonthlyProviderCosts,
  buildMonthWindow,
  computeMeanCostPerStudy,
  computeMeanDelta,
  computeMonthSpend,
  deriveAvailableModels,
  MonthlyProviderCostBucket,
  rowsInMonth,
  shiftMonths,
  TaskCostRow,
} from '../domain';

export interface AiCostsBudget {
  monthToDateUsd: number;
  budgetUsd: number | null;
  unpricedCalls: number;
}

export interface AiCostsResult {
  budget: AiCostsBudget;
  monthlyProviderCosts: MonthlyProviderCostBucket[];
  meanCostPerStudyUsd: number | null;
  meanCostPerStudyDeltaUsd: number | null;
  tasks: TaskCostRow[];
  availableModels: AiCostsModelOption[];
  totalCalls: number;
}

/**
 * `gapFinderAiCosts` (design D1, add-gap-finder-ai-costs-view): server-side, read-only aggregation
 * over `ai_usage`/`ai_task_config`/`ai_price` + the monthly budget — calques `SystemHealthHandler`'s
 * anatomy (composite `@Injectable`, `Get*Handler` reads with a bounded `where`, `Promise.all`, all
 * math delegated to pure `domain/` aggregators). Reuses `BudgetCheckService` (single source of
 * truth for month-to-date spend + budget, design D2) rather than recomputing it — the current-month
 * bucket of `monthlyProviderCosts` and `budget.monthToDateUsd` are guaranteed to agree because both
 * ultimately read the SAME `ai_usage` rows through the SAME UTC month boundaries.
 */
@Injectable()
export class AiCostsHandler {
  constructor(
    private readonly getAiUsagesHandler: GapFinderGetAiUsagesHandler,
    private readonly getAiTaskConfigsHandler: GapFinderGetAiTaskConfigsHandler,
    private readonly getAiPricesHandler: GapFinderGetAiPricesHandler,
    private readonly budgetCheckService: BudgetCheckService,
  ) {}

  async main(now: Date = new Date(), handlerMeta?: HandlerMeta): Promise<AiCostsResult> {
    const months = buildMonthWindow(now, AI_COSTS_MONTHS_WINDOW);
    const windowStart = months[0];
    const currentMonthStart = months[months.length - 1];
    const previousMonthStart = months[months.length - 2];
    // Upper bound (F4 fix): consistent with BudgetCheckService's half-open interval — without it,
    // a future-dated row (clock skew / bad data) has no larger window month to fall into and gets
    // misattributed to the CURRENT month's bucket by `bucketMonthlyProviderCosts`, over-counting it.
    const nextMonthStart = shiftMonths(currentMonthStart, 1);

    const [usageRows, taskConfigRows, priceRows, budgetCheck] = await Promise.all([
      this.getAiUsagesHandler.main(
        { where: { calledAt: { gte: windowStart, lt: nextMonthStart } } },
        undefined,
        handlerMeta,
      ),
      this.getAiTaskConfigsHandler.main({}, undefined, handlerMeta),
      this.getAiPricesHandler.main({}, undefined, handlerMeta),
      this.budgetCheckService.checkBudget(now, handlerMeta),
    ]);

    const rows: GapFinderAiUsage[] = usageRows;
    const currentMonthRows = rowsInMonth(rows, currentMonthStart);
    const previousMonthRows = rowsInMonth(rows, previousMonthStart);

    // Rounded HERE, at the handler boundary only (F3 fix) — BudgetCheckService.monthToDateUsd
    // itself stays unrounded (it feeds the middleware hard cap, out of scope for this view).
    // `computeMeanCostPerStudy` below divides this ROUNDED value, matching `computeMonthSpend`
    // (used for the previous month), which already rounds before dividing — same precision
    // treatment on both sides of the delta (W4 fix), no asymmetry.
    const monthToDateUsd = roundToScale(budgetCheck.monthToDateUsd, 2);

    const meanCostPerStudyUsd = computeMeanCostPerStudy(monthToDateUsd, currentMonthRows);
    const previousMonthSpend = computeMonthSpend(previousMonthRows);
    const meanCostPerStudyPreviousUsd = computeMeanCostPerStudy(previousMonthSpend, previousMonthRows);

    const monthUnpricedCalls = currentMonthRows.reduce(
      (count, row) => (toFiniteNumber(row.costUsd) === null ? count + 1 : count),
      0,
    );

    return {
      budget: {
        monthToDateUsd,
        budgetUsd: budgetCheck.budgetUsd,
        unpricedCalls: monthUnpricedCalls,
      },
      monthlyProviderCosts: bucketMonthlyProviderCosts(rows, months),
      meanCostPerStudyUsd,
      meanCostPerStudyDeltaUsd: computeMeanDelta(meanCostPerStudyUsd, meanCostPerStudyPreviousUsd),
      tasks: aggregateTaskCosts(taskConfigRows, currentMonthRows),
      availableModels: deriveAvailableModels(priceRows),
      totalCalls: rows.length,
    };
  }
}
