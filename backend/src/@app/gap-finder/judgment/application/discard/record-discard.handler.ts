import { GapFinderWatchlistItemStatusEnum } from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import {
  GapFinderGetWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
} from '@app/gap-finder/watchlist-item';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { RecordDecisionResponse, RecordDiscardInput } from '../../domain/judgment.types';

/**
 * Sub-handler for outcome DISCARD (design D2, D6): writes ONE aggregate (`decision`) and, within
 * the SAME transaction (threaded via `handlerMeta`), archives any active watch (WAITING|ALERTED)
 * of the same company — a discard settles the watch, it does not leave it dangling.
 */
@Injectable()
export class RecordDiscardHandler {
  constructor(
    private readonly createDecisionHandler: GapFinderCreateDecisionHandler,
    private readonly getWatchlistItemsHandler: GapFinderGetWatchlistItemsHandler,
    private readonly updateWatchlistItemByIdHandler: GapFinderUpdateWatchlistItemByIdHandler,
  ) {}

  async main(
    input: RecordDiscardInput,
    priceAtDecision: number,
    handlerMeta?: HandlerMeta,
  ): Promise<RecordDecisionResponse> {
    const decision = await this.createDecisionHandler.main(
      {
        id: uuid(),
        studyId: input.studyId,
        companyId: input.companyId,
        outcome: 'DISCARD',
        comment: input.comment,
        discardCategory: input.discardCategory,
        waitKind: null,
        interestPriceLow: null,
        interestPriceHigh: null,
        ownThesis: input.ownThesis ?? null,
        killCriteria: input.killCriteria ?? null,
        priceAtDecision,
        benchmarkSector: null,
        benchmarkMarket: null,
      } as never,
      handlerMeta,
    );

    await this.archiveActiveWatch(input.companyId, handlerMeta);

    return { decisionId: decision.id, outcome: 'DISCARD' };
  }

  /** Design D6 — DISCARD transitions any WAITING|ALERTED watch of the same company to ARCHIVED. */
  private async archiveActiveWatch(companyId: string, handlerMeta?: HandlerMeta): Promise<void> {
    const activeItems = await this.getWatchlistItemsHandler.main(
      {
        where: {
          companyId: { eq: companyId },
          status: {
            in: [
              GapFinderWatchlistItemStatusEnum.WAITING,
              GapFinderWatchlistItemStatusEnum.ALERTED,
            ],
          },
        },
      },
      undefined,
      handlerMeta,
    );

    for (const item of activeItems) {
      await this.updateWatchlistItemByIdHandler.main(
        { id: item.id, status: GapFinderWatchlistItemStatusEnum.ARCHIVED },
        undefined,
        handlerMeta,
      );
    }
  }
}
