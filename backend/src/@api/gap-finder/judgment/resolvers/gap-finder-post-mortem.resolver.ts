import {
  GapFinderDecisionDiscardCategoryEnum,
  GapFinderPositionExitReasonEnum,
  GapFinderPostMortem as GapFinderPostMortemGraphql,
  GapFinderStudyVerdictEnum,
} from '@api/graphql';
import { PostMortemHandler, PostMortemResult } from '@app/gap-finder/judgment';
import { Auth } from '@aurora/decorators';
import { Query, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderPostMortem` (design D5, HR-FLOWS-001). All aggregation
 * logic lives in `PostMortemHandler.main`; `mapPostMortem` below only maps the domain response's
 * plain string-literal enums onto the GraphQL SDL's nominal enum types.
 *
 * Reuses `gapFinder.judgment.access` (design D8) — no new permission: the query exposes data
 * derived from the same aggregates V5 already protects with this permission.
 */
@Resolver()
@Auth('gapFinder.judgment.access')
export class GapFinderPostMortemResolver {
  constructor(private readonly handler: PostMortemHandler) {}

  @Query('gapFinderPostMortem')
  async main(): Promise<GapFinderPostMortemGraphql> {
    const result = await this.handler.main();

    return mapPostMortem(result);
  }
}

function mapPostMortem(result: PostMortemResult): GapFinderPostMortemGraphql {
  return {
    omissionCostByCategory: result.omissionCostByCategory.map((bucket) => ({
      discardCategory: GapFinderDecisionDiscardCategoryEnum[bucket.discardCategory],
      meanReturnPct: bucket.meanReturnPct,
      n: bucket.n,
    })),
    waitEfficacy: result.waitEfficacy,
    positionsPnl: {
      overall: result.positionsPnl.overall,
      byExitReason: result.positionsPnl.byExitReason.map((bucket) => ({
        exitReason: GapFinderPositionExitReasonEnum[bucket.exitReason],
        meanRealizedPnlPct: bucket.meanRealizedPnlPct,
        n: bucket.n,
      })),
    },
    postSaleReturn: result.postSaleReturn,
    hitRateByVerdict: result.hitRateByVerdict.map((bucket) => ({
      verdict: GapFinderStudyVerdictEnum[bucket.verdict],
      rate: bucket.rate,
      n: bucket.n,
    })),
  };
}
