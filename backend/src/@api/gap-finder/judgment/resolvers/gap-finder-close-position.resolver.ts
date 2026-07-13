import {
  GapFinderClosePositionInput as GapFinderClosePositionGraphqlInput,
  GapFinderClosePositionResponse,
  GapFinderPositionStatusEnum,
} from '@api/graphql';
import { ClosePositionHandler } from '@app/gap-finder/judgment';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, HandlerMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

/**
 * Thin GraphQL transport for `gapFinderClosePosition` (design D6, HR-FLOWS-001). All business
 * logic (OPEN/ENTRY guard, EXIT append, realized P/L) lives in `ClosePositionHandler.main`.
 */
@Resolver()
@Auth('gapFinder.judgment.create')
export class GapFinderClosePositionResolver {
  constructor(private readonly handler: ClosePositionHandler) {}

  @Mutation('gapFinderClosePosition')
  async main(
    @Args('payload') payload: GapFinderClosePositionGraphqlInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderClosePositionResponse> {
    const handlerMeta: HandlerMeta = { timezone, repositoryOptions: { auditing } };

    const response = await this.handler.main(
      {
        positionId: payload.positionId,
        eventDate: payload.eventDate,
        exitPrice: payload.exitPrice,
        exitReason: payload.exitReason,
        exitKillCriterion: payload.exitKillCriterion ?? undefined,
      },
      handlerMeta,
    );

    return {
      positionId: response.positionId,
      status: GapFinderPositionStatusEnum.CLOSED,
      realizedPnl: response.realizedPnl,
      realizedPnlPct: response.realizedPnlPct,
    };
  }
}
