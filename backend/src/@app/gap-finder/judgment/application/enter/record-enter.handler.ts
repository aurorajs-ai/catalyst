import {
  GapFinderPositionEventKindEnum,
  GapFinderPositionStatusEnum,
  GapFinderWatchlistItemStatusEnum,
} from '@api/graphql';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import { GapFinderCreatePositionHandler } from '@app/gap-finder/position';
import { GapFinderCreatePositionEventHandler } from '@app/gap-finder/position-event';
import {
  GapFinderGetWatchlistItemsHandler,
  GapFinderUpdateWatchlistItemByIdHandler,
} from '@app/gap-finder/watchlist-item';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import {
  DEFAULT_BENCHMARK_MARKET,
  RecordDecisionResponse,
  RecordEnterInput,
} from '../../domain/judgment.types';

/**
 * Sub-handler for outcome ENTER (design D2, D5, D6): writes THREE aggregates in the SAME
 * transaction — `decision`, `position` (OPEN), `position-event` (ENTRY) — and, within the same
 * tx, converts any active watch (WAITING|ALERTED) of the same company to CONVERTED (a wait that
 * ends in entry is no longer "waiting").
 */
@Injectable()
export class RecordEnterHandler {
  constructor(
    private readonly createDecisionHandler: GapFinderCreateDecisionHandler,
    private readonly createPositionHandler: GapFinderCreatePositionHandler,
    private readonly createPositionEventHandler: GapFinderCreatePositionEventHandler,
    private readonly getWatchlistItemsHandler: GapFinderGetWatchlistItemsHandler,
    private readonly updateWatchlistItemByIdHandler: GapFinderUpdateWatchlistItemByIdHandler,
  ) {}

  async main(
    input: RecordEnterInput,
    priceAtDecision: number,
    handlerMeta?: HandlerMeta,
  ): Promise<RecordDecisionResponse> {
    const eventDate = input.eventDate ?? new Date().toISOString().slice(0, 10);

    const decision = await this.createDecisionHandler.main(
      {
        id: uuid(),
        studyId: input.studyId,
        companyId: input.companyId,
        outcome: 'ENTER',
        comment: input.comment,
        discardCategory: null,
        waitKind: null,
        interestPriceLow: null,
        interestPriceHigh: null,
        ownThesis: input.ownThesis ?? null,
        killCriteria: input.killCriteria ?? null,
        priceAtDecision,
        benchmarkSector: input.benchmarkSector ?? null,
        benchmarkMarket: input.benchmarkMarket ?? DEFAULT_BENCHMARK_MARKET,
      } as never,
      handlerMeta,
    );

    const position = await this.createPositionHandler.main(
      {
        id: uuid(),
        companyId: input.companyId,
        decisionId: decision.id,
        status: GapFinderPositionStatusEnum.OPEN,
        openedAt: eventDate,
      },
      handlerMeta,
    );

    const positionEvent = await this.createPositionEventHandler.main(
      {
        id: uuid(),
        positionId: position.id,
        kind: GapFinderPositionEventKindEnum.ENTRY,
        eventDate,
        price: input.entryPrice,
        quantity: input.quantity,
      },
      handlerMeta,
    );

    await this.convertActiveWatch(input.companyId, handlerMeta);

    return {
      decisionId: decision.id,
      outcome: 'ENTER',
      positionId: position.id,
      positionEventId: positionEvent.id,
    };
  }

  /** Design D6 — ENTER transitions any WAITING|ALERTED watch of the same company to CONVERTED. */
  private async convertActiveWatch(companyId: string, handlerMeta?: HandlerMeta): Promise<void> {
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
        { id: item.id, status: GapFinderWatchlistItemStatusEnum.CONVERTED },
        undefined,
        handlerMeta,
      );
    }
  }
}
