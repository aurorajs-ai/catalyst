import { GapFinderPositionEventKindEnum, GapFinderPositionStatusEnum } from '@api/graphql';
import {
  GapFinderFindPositionByIdHandler,
  GapFinderUpdatePositionByIdHandler,
} from '@app/gap-finder/position';
import { GapFinderCreatePositionEventHandler } from '@app/gap-finder/position-event';
import { DRIZZLE_CONNECTION, HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { computeRealizedPnl } from '../domain/evaluators';
import { ClosePositionInput, ClosePositionResponse } from '../domain/judgment.types';

/** Calque `HubTransactionalConnection` (see `record-decision.handler.ts`). */
interface JudgmentTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * `gapFinderClosePosition` (design D6): validates the position is OPEN with a recorded ENTRY
 * event, then in ONE transaction appends a `position-event` EXIT (never updates/deletes existing
 * events — BR-GAPFINDER-002) and updates the position to CLOSED with the computed, schema-scale
 * rounded realized P/L (`computeRealizedPnl`, design D3). Benchmark/alpha fields are left
 * untouched (NULL) — the shadow cron (cambio 7) may fill them later.
 */
@Injectable()
export class ClosePositionHandler {
  constructor(
    private readonly findPositionByIdHandler: GapFinderFindPositionByIdHandler,
    private readonly createPositionEventHandler: GapFinderCreatePositionEventHandler,
    private readonly updatePositionByIdHandler: GapFinderUpdatePositionByIdHandler,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: JudgmentTransactionalConnection,
  ) {}

  async main(input: ClosePositionInput, handlerMeta?: HandlerMeta): Promise<ClosePositionResponse> {
    if (input.exitReason === 'KILL_CRITERION' && !input.exitKillCriterion) {
      throw new BadRequestException({
        message: 'exitKillCriterion is required when exitReason is KILL_CRITERION',
        translation: 'gapFinder.error.judgmentExitKillCriterionRequired',
      });
    }

    const position = await this.findPositionByIdHandler.main(
      input.positionId,
      { relations: { positionEvents: true } },
      handlerMeta,
    );

    if (position.status !== GapFinderPositionStatusEnum.OPEN) {
      throw new BadRequestException({
        message: `Position "${input.positionId}" is not OPEN; only an open position can be closed.`,
        translation: 'gapFinder.error.judgmentPositionNotOpen',
      });
    }

    const entryEvent = position.positionEvents?.find(
      (event) => event?.kind === GapFinderPositionEventKindEnum.ENTRY,
    );

    if (!entryEvent) {
      throw new BadRequestException({
        message: `Position "${input.positionId}" has no recorded ENTRY event; cannot compute realized P/L.`,
        translation: 'gapFinder.error.judgmentPositionMissingEntryEvent',
      });
    }

    // Read-boundary normalization: Drizzle returns `numeric` columns as STRINGS at runtime even
    // though the entity type says `number` (postgres numeric preserves precision as text). The
    // math below coerces, but the EXIT payload's `quantity` would fail the generated handler's
    // @Sanitize decimal validation ("expected number, got string") — found by judgment.e2e-spec.
    const entryPrice = Number(entryEvent.price);
    const entryQuantity = Number(entryEvent.quantity);

    const { realizedPnl, realizedPnlPct } = computeRealizedPnl(
      entryPrice,
      input.exitPrice,
      entryQuantity,
    );

    await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: t },
      };

      await this.createPositionEventHandler.main(
        {
          id: uuid(),
          positionId: input.positionId,
          kind: GapFinderPositionEventKindEnum.EXIT,
          eventDate: input.eventDate,
          price: input.exitPrice,
          quantity: entryQuantity,
        },
        txMeta,
      );

      await this.updatePositionByIdHandler.main(
        {
          id: input.positionId,
          status: GapFinderPositionStatusEnum.CLOSED,
          closedAt: input.eventDate,
          exitReason: input.exitReason,
          exitKillCriterion:
            input.exitReason === 'KILL_CRITERION' ? (input.exitKillCriterion ?? null) : null,
          realizedPnl,
          realizedPnlPct,
        } as never,
        undefined,
        txMeta,
      );
    });

    return { positionId: input.positionId, status: 'CLOSED', realizedPnl, realizedPnlPct };
  }
}
