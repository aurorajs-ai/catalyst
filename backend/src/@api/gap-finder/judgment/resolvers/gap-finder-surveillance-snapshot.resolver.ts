import {
  GapFinderDecisionOutcomeEnum,
  GapFinderDecisionWaitKindEnum,
  GapFinderKillCriterionEvaluation as GapFinderKillCriterionEvaluationGraphql,
  GapFinderSurveillanceDecisionSummary as GapFinderSurveillanceDecisionSummaryGraphql,
  GapFinderSurveillancePositionRow as GapFinderSurveillancePositionRowGraphql,
  GapFinderSurveillanceSnapshot as GapFinderSurveillanceSnapshotGraphql,
  GapFinderSurveillanceWatchlistRow as GapFinderSurveillanceWatchlistRowGraphql,
  GapFinderWatchlistItemStatusEnum,
} from '@api/graphql';
import type {
  KillCriterionEvaluation,
  SurveillanceDecisionSummary,
  SurveillancePositionRow,
  SurveillanceSnapshot,
  SurveillanceWatchlistRow,
} from '@app/gap-finder/judgment';
import { SurveillanceSnapshotHandler } from '@app/gap-finder/judgment';
import { Auth } from '@aurora/decorators';
import { HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderSurveillanceSnapshot` (design D3, HR-FLOWS-001). All
 * business logic (relation composition, quote resolution, evaluation) lives in
 * `SurveillanceSnapshotHandler.main`; `mapSnapshot` below only maps the domain response's plain
 * string-literal enums onto the GraphQL SDL's nominal enum types.
 */
@Resolver()
@Auth('gapFinder.judgment.access')
export class GapFinderSurveillanceSnapshotResolver {
  constructor(private readonly handler: SurveillanceSnapshotHandler) {}

  @Query('gapFinderSurveillanceSnapshot')
  async main(@Timezone() timezone?: string): Promise<GapFinderSurveillanceSnapshotGraphql> {
    const handlerMeta: HandlerMeta = { timezone };

    const snapshot = await this.handler.main(handlerMeta);

    return mapSnapshot(snapshot);
  }
}

function mapKillCriteria(
  evaluations: KillCriterionEvaluation[],
): GapFinderKillCriterionEvaluationGraphql[] {
  return evaluations.map((evaluation) => ({
    criterion: evaluation.criterion,
    auto: evaluation.auto,
    status: evaluation.status,
    metric: evaluation.metric ?? null,
    threshold: evaluation.threshold ?? null,
    direction: evaluation.direction ?? null,
    triggeredAt: evaluation.triggeredAt ?? null,
  }));
}

function mapDecision(
  decision: SurveillanceDecisionSummary,
): GapFinderSurveillanceDecisionSummaryGraphql {
  return {
    id: decision.id,
    outcome: GapFinderDecisionOutcomeEnum[decision.outcome],
    comment: decision.comment,
    waitKind: decision.waitKind ? GapFinderDecisionWaitKindEnum[decision.waitKind] : null,
    interestPriceLow: decision.interestPriceLow ?? null,
    interestPriceHigh: decision.interestPriceHigh ?? null,
    ownThesis: decision.ownThesis ?? null,
    killCriteria: decision.killCriteria ?? null,
    priceAtDecision: decision.priceAtDecision,
  };
}

function mapWatchlistRow(row: SurveillanceWatchlistRow): GapFinderSurveillanceWatchlistRowGraphql {
  return {
    watchlistItemId: row.watchlistItemId,
    status: GapFinderWatchlistItemStatusEnum[row.status],
    createdAt: row.createdAt ?? null,
    nextEarnings: row.nextEarnings ?? null,
    notes: row.notes ?? null,
    company: row.company,
    decision: mapDecision(row.decision),
    quote: row.quote,
    degraded: row.degraded,
    range: row.range ?? null,
    killCriteria: mapKillCriteria(row.killCriteria),
    earningsNear: row.earningsNear,
  };
}

function mapPositionRow(row: SurveillancePositionRow): GapFinderSurveillancePositionRowGraphql {
  return {
    positionId: row.positionId,
    company: row.company,
    decision: mapDecision(row.decision),
    entryPrice: row.entryPrice,
    quantity: row.quantity,
    quote: row.quote,
    degraded: row.degraded,
    latentPnl: row.latentPnl ?? null,
    killCriteria: mapKillCriteria(row.killCriteria),
  };
}

function mapSnapshot(snapshot: SurveillanceSnapshot): GapFinderSurveillanceSnapshotGraphql {
  return {
    watchlist: snapshot.watchlist.map(mapWatchlistRow),
    positions: snapshot.positions.map(mapPositionRow),
  };
}
