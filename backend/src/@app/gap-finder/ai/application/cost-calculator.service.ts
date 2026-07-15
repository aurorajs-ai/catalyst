import { GapFinderGetAiPricesHandler } from '@app/gap-finder/ai-price';
import { roundToScale, toFiniteNumber } from '@app/gap-finder/judgment/domain/evaluators';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { LlmUsage } from '../domain/ports';

/** `ai_usage.costUsd` is `decimal(12,6)` — see `judgment`'s `roundToScale` gotcha. */
const COST_SCALE = 6;
const TOKENS_PER_MTOK = 1_000_000;

type AiPriceRow = {
  inputPerMtok?: unknown;
  outputPerMtok?: unknown;
  cachedPerMtok?: unknown;
};

/**
 * Resolves cost from the latest applicable `ai_price` row and rounds to scale (design D6, step 6
 * of the middleware). Uses the GET (list) handler with `order: validFrom desc, limit: 1` rather
 * than FIND — "no price row" is an expected outcome here (`costUsd: null`), not a thrown
 * `NotFoundException`.
 *
 * `ai_price.validFrom` rows MUST be seeded midnight-UTC-normalized (date-only compare against
 * `calledAtDate`, itself sliced to `yyyy-MM-dd`) — a time-of-day component on a seeded row would
 * silently shift which row wins the `lte` + `order desc` resolution.
 */
@Injectable()
export class CostCalculatorService {
  constructor(private readonly getAiPricesHandler: GapFinderGetAiPricesHandler) {}

  /**
   * Two-step price lookup (F2 fix): providers' SDKs ECHO a dated snapshot in the response
   * (`echoedModel`, e.g. "claude-sonnet-4-5-20250929"), but operators typically seed `ai_price`
   * keyed on the ALIAS configured in `ai_task_config` (`configuredModel`, e.g.
   * "claude-sonnet-4-5") — a lookup keyed on `echoedModel` alone silently returns no row (`null`
   * cost) even though the task IS priced, letting FR-29's hard cap never trip. Resolution order:
   * try `echoedModel` FIRST (an operator who priced the exact dated snapshot wins), then fall back
   * to `configuredModel`. `ai_usage.model` still persists `echoedModel` regardless (provenance
   * truth, FR-30) — only this PRICE lookup falls back, never the persisted record.
   */
  async computeCost(
    providerId: string,
    echoedModel: string,
    configuredModel: string,
    usage: LlmUsage,
    calledAt: Date,
    handlerMeta?: HandlerMeta,
  ): Promise<number | null> {
    const calledAtDate = calledAt.toISOString().slice(0, 10);

    const price =
      (await this.findLatestPrice(providerId, echoedModel, calledAtDate, handlerMeta)) ??
      (echoedModel === configuredModel
        ? null
        : await this.findLatestPrice(providerId, configuredModel, calledAtDate, handlerMeta));

    if (!price) {
      return null;
    }

    const inputPerMtok = toFiniteNumber(price.inputPerMtok) ?? 0;
    const outputPerMtok = toFiniteNumber(price.outputPerMtok) ?? 0;
    const cachedPerMtok = toFiniteNumber(price.cachedPerMtok) ?? 0;

    const rawCost =
      (usage.inputTokens / TOKENS_PER_MTOK) * inputPerMtok +
      (usage.outputTokens / TOKENS_PER_MTOK) * outputPerMtok +
      ((usage.cachedTokens ?? 0) / TOKENS_PER_MTOK) * cachedPerMtok;

    return roundToScale(rawCost, COST_SCALE);
  }

  private async findLatestPrice(
    providerId: string,
    model: string,
    calledAtDate: string,
    handlerMeta?: HandlerMeta,
  ): Promise<AiPriceRow | null> {
    const rows = await this.getAiPricesHandler.main(
      {
        where: {
          provider: { eq: providerId },
          model: { eq: model },
          validFrom: { lte: calledAtDate },
        },
        order: [{ field: 'validFrom', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      handlerMeta,
    );
    const [price] = rows;

    return price ?? null;
  }
}
