import {
  GapFinderAiCosts as GapFinderAiCostsGraphql,
  GapFinderAiCostsBudget as GapFinderAiCostsBudgetGraphql,
  GapFinderAiCostsMonthlyProvider as GapFinderAiCostsMonthlyProviderGraphql,
  GapFinderAiCostsModelOption as GapFinderAiCostsModelOptionGraphql,
  GapFinderAiCostsTask as GapFinderAiCostsTaskGraphql,
} from '@api/graphql';
import {
  AiCostsBudget,
  AiCostsHandler,
  AiCostsModelOption,
  AiCostsResult,
  MonthlyProviderCostBucket,
  TaskCostRow,
} from '@app/gap-finder/ai-costs';
import { Auth } from '@aurora/decorators';
import { HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderAiCosts` (design D1, HR-FLOWS-001). All aggregation lives
 * in `AiCostsHandler.main`; `mapAiCosts` below only reshapes the plain result onto the GraphQL
 * SDL's nominal types — no business logic, no dispatch (calques `GapFinderSystemHealthResolver`).
 */
@Resolver()
@Auth('gapFinder.aiCosts.access')
export class GapFinderAiCostsResolver {
  constructor(private readonly handler: AiCostsHandler) {}

  @Query('gapFinderAiCosts')
  async main(@Timezone() timezone?: string): Promise<GapFinderAiCostsGraphql> {
    const handlerMeta: HandlerMeta = { timezone };

    const result = await this.handler.main(new Date(), handlerMeta);

    return mapAiCosts(result);
  }
}

function mapBudget(budget: AiCostsBudget): GapFinderAiCostsBudgetGraphql {
  return {
    monthToDateUsd: budget.monthToDateUsd,
    budgetUsd: budget.budgetUsd,
    unpricedCalls: budget.unpricedCalls,
  };
}

function mapMonthlyProvider(
  bucket: MonthlyProviderCostBucket,
): GapFinderAiCostsMonthlyProviderGraphql {
  return {
    month: bucket.month,
    provider: bucket.provider,
    costUsd: bucket.costUsd,
    unpricedCalls: bucket.unpricedCalls,
  };
}

function mapTask(row: TaskCostRow): GapFinderAiCostsTaskGraphql {
  return {
    id: row.id,
    task: row.task,
    provider: row.provider,
    model: row.model,
    monthCostUsd: row.monthCostUsd,
    unitCostUsd: row.unitCostUsd,
    unpricedCalls: row.unpricedCalls,
  };
}

function mapModelOption(option: AiCostsModelOption): GapFinderAiCostsModelOptionGraphql {
  return { provider: option.provider, model: option.model };
}

export function mapAiCosts(result: AiCostsResult): GapFinderAiCostsGraphql {
  return {
    budget: mapBudget(result.budget),
    monthlyProviderCosts: result.monthlyProviderCosts.map(mapMonthlyProvider),
    meanCostPerStudyUsd: result.meanCostPerStudyUsd,
    meanCostPerStudyDeltaUsd: result.meanCostPerStudyDeltaUsd,
    tasks: result.tasks.map(mapTask),
    availableModels: result.availableModels.map(mapModelOption),
    totalCalls: result.totalCalls,
  };
}
