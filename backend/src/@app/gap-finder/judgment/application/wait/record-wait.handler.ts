import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import { GapFinderCreateWatchlistItemHandler } from '@app/gap-finder/watchlist-item';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { RecordDecisionResponse, RecordWaitInput } from '../../domain/judgment.types';

/**
 * Sub-handler for outcome WAIT (design D2): writes TWO aggregates in the SAME transaction —
 * `decision` (with the interest range for VALUATION waits, null for TIMING) and `watchlist-item`
 * (status WAITING), linked to the decision and company just created.
 */
@Injectable()
export class RecordWaitHandler {
  constructor(
    private readonly createDecisionHandler: GapFinderCreateDecisionHandler,
    private readonly createWatchlistItemHandler: GapFinderCreateWatchlistItemHandler,
  ) {}

  async main(
    input: RecordWaitInput,
    priceAtDecision: number,
    handlerMeta?: HandlerMeta,
  ): Promise<RecordDecisionResponse> {
    const decision = await this.createDecisionHandler.main(
      {
        id: uuid(),
        studyId: input.studyId,
        companyId: input.companyId,
        outcome: 'WAIT',
        comment: input.comment,
        discardCategory: null,
        waitKind: input.waitKind,
        interestPriceLow: input.waitKind === 'VALUATION' ? (input.interestPriceLow ?? null) : null,
        interestPriceHigh:
          input.waitKind === 'VALUATION' ? (input.interestPriceHigh ?? null) : null,
        ownThesis: input.ownThesis ?? null,
        killCriteria: input.killCriteria ?? null,
        priceAtDecision,
        benchmarkSector: null,
        benchmarkMarket: null,
      } as never,
      handlerMeta,
    );

    const watchlistItem = await this.createWatchlistItemHandler.main(
      {
        id: uuid(),
        companyId: input.companyId,
        decisionId: decision.id,
        status: GapFinderWatchlistItemStatusEnum.WAITING,
        nextEarnings: input.nextEarnings ?? null,
        notes: input.notes ?? null,
      },
      handlerMeta,
    );

    return { decisionId: decision.id, outcome: 'WAIT', watchlistItemId: watchlistItem.id };
  }
}
