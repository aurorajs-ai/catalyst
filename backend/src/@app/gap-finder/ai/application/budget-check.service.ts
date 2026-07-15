import { GapFinderGetAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { toFiniteNumber } from '@app/gap-finder/judgment/domain/evaluators';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { IToolsKeyValueConfig, TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const GAP_FINDER_AI_MONTHLY_BUDGET_KEY = 'gapFinder.ai.monthlyBudgetUsd';

export interface BudgetCheckResult {
  exceeded: boolean;
  monthToDateUsd: number;
  budgetUsd: number | null;
}

/**
 * Budget check (design D5): resolves the monthly cap (key-value, falling back to env, fail-open
 * with a warning when neither is configured) and computes month-to-date spend by SUMMING
 * `ai_usage.costUsd` in application code — `ai-usage.aurora.yaml` deliberately excludes the `sum`
 * operation (append-only accounting invariant), so there is no generated aggregation handler to
 * call; this mirrors how V8's system-health handler reads via `Get*` handlers with a bounded
 * `where` instead of a DB-side aggregate.
 */
@Injectable()
export class BudgetCheckService {
  private readonly logger = new Logger(BudgetCheckService.name);

  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly keyValueConfig: IToolsKeyValueConfig,
    private readonly getAiUsagesHandler: GapFinderGetAiUsagesHandler,
    private readonly configService: ConfigService,
  ) {}

  async checkBudget(now: Date = new Date(), handlerMeta?: HandlerMeta): Promise<BudgetCheckResult> {
    const budgetUsd = await this.resolveBudget();
    const monthToDateUsd = await this.computeMonthToDate(now, handlerMeta);

    if (budgetUsd === null) {
      this.logger.warn(
        'No AI monthly budget configured (neither "gapFinder.ai.monthlyBudgetUsd" key-value nor ' +
          'AI_MONTHLY_BUDGET_USD env) — failing open, the hard cap is NOT enforced.',
      );
      return { exceeded: false, monthToDateUsd, budgetUsd: null };
    }

    return { exceeded: monthToDateUsd >= budgetUsd, monthToDateUsd, budgetUsd };
  }

  private async resolveBudget(): Promise<number | null> {
    const fromKeyValue = await this.keyValueConfig.getKeyValue(GAP_FINDER_AI_MONTHLY_BUDGET_KEY);
    const parsedKeyValue = toFiniteNumber(fromKeyValue);

    if (parsedKeyValue !== null) {
      return parsedKeyValue;
    }

    const fromEnv = this.configService.get<string>('AI_MONTHLY_BUDGET_USD', '');
    return toFiniteNumber(fromEnv || null);
  }

  private async computeMonthToDate(now: Date, handlerMeta?: HandlerMeta): Promise<number> {
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    const nextMonthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
    ).toISOString();

    const rows = await this.getAiUsagesHandler.main(
      { where: { calledAt: { gte: monthStart, lt: nextMonthStart } } },
      undefined,
      handlerMeta,
    );

    return rows.reduce((sum: number, row: { costUsd?: unknown }) => {
      const cost = toFiniteNumber(row.costUsd);
      return cost === null ? sum : sum + cost;
    }, 0);
  }
}
