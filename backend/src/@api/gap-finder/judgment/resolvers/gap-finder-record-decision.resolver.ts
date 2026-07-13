import {
  GapFinderDecisionOutcomeEnum,
  GapFinderKillCriterionInput as GapFinderKillCriterionGraphqlInput,
  GapFinderRecordDecisionInput as GapFinderRecordDecisionGraphqlInput,
  GapFinderRecordDecisionResponse,
} from '@api/graphql';
import type { KillCriterionEntry, RecordDecisionInput } from '@app/gap-finder/judgment';
import { RecordDecisionHandler } from '@app/gap-finder/judgment';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderRecordDecision` (design D2, HR-FLOWS-001). ALL business
 * logic — per-outcome validation, price resolution, transaction, dispatch — lives in
 * `RecordDecisionHandler.main`. This resolver only maps the wire shape at the boundary: GraphQL
 * has no input-union type, so `mapInput` below is a structural mapping guard (can this flat,
 * all-optional wire payload even BE narrowed into the domain's discriminated union?), never a
 * business decision — the composite's `assertValidInput` remains the single authoritative gate
 * (same translation keys, deliberately) and the sub-handler dispatch is 100% the composite's.
 */
@Resolver()
@Auth('gapFinder.judgment.create')
export class GapFinderRecordDecisionResolver {
  constructor(private readonly handler: RecordDecisionHandler) {}

  @Mutation('gapFinderRecordDecision')
  async main(
    @Args('payload') payload: GapFinderRecordDecisionGraphqlInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderRecordDecisionResponse> {
    const handlerMeta: HandlerMeta = { timezone, repositoryOptions: { auditing } };

    const response = await this.handler.main(mapInput(payload), handlerMeta);

    return {
      decisionId: response.decisionId,
      outcome: GapFinderDecisionOutcomeEnum[response.outcome],
      watchlistItemId: response.watchlistItemId ?? null,
      positionId: response.positionId ?? null,
      positionEventId: response.positionEventId ?? null,
    };
  }
}

function mapKillCriteria(
  killCriteria: GapFinderKillCriterionGraphqlInput[] | null | undefined,
): KillCriterionEntry[] | undefined {
  if (!killCriteria) {
    return undefined;
  }

  return killCriteria.map((entry) => ({
    criterion: entry.criterion,
    auto: entry.auto,
    metric: entry.metric ?? undefined,
    threshold: entry.threshold ?? undefined,
    direction: (entry.direction as 'above' | 'below' | undefined) ?? undefined,
    triggeredAt: entry.triggeredAt ?? undefined,
  }));
}

function mapInput(payload: GapFinderRecordDecisionGraphqlInput): RecordDecisionInput {
  const base = {
    studyId: payload.studyId,
    companyId: payload.companyId,
    comment: payload.comment,
    ownThesis: payload.ownThesis ?? undefined,
    killCriteria: mapKillCriteria(payload.killCriteria),
  };

  switch (payload.outcome) {
    case GapFinderDecisionOutcomeEnum.DISCARD:
      if (!payload.discardCategory) {
        throw new BadRequestException({
          message: 'discardCategory is required when outcome is DISCARD',
          translation: 'gapFinder.error.judgmentDiscardCategoryRequired',
        });
      }
      return { ...base, outcome: 'DISCARD', discardCategory: payload.discardCategory };

    case GapFinderDecisionOutcomeEnum.WAIT:
      if (!payload.waitKind) {
        throw new BadRequestException({
          message: 'waitKind is required when outcome is WAIT',
          translation: 'gapFinder.error.judgmentWaitKindRequired',
        });
      }
      return {
        ...base,
        outcome: 'WAIT',
        waitKind: payload.waitKind,
        interestPriceLow: payload.interestPriceLow ?? undefined,
        interestPriceHigh: payload.interestPriceHigh ?? undefined,
        nextEarnings: payload.nextEarnings ?? undefined,
        notes: payload.notes ?? undefined,
      };

    case GapFinderDecisionOutcomeEnum.ENTER:
      if (payload.entryPrice == null || payload.quantity == null) {
        throw new BadRequestException({
          message: 'entryPrice and quantity are required when outcome is ENTER',
          translation: 'gapFinder.error.judgmentEntryPriceInvalid',
        });
      }
      return {
        ...base,
        outcome: 'ENTER',
        entryPrice: payload.entryPrice,
        quantity: payload.quantity,
        eventDate: payload.eventDate ?? undefined,
        benchmarkSector: payload.benchmarkSector ?? undefined,
        benchmarkMarket: payload.benchmarkMarket ?? undefined,
      };

    default:
      throw new BadRequestException({
        message: 'outcome must be one of DISCARD, WAIT, ENTER',
        translation: 'gapFinder.error.judgmentOutcomeInvalid',
      });
  }
}
