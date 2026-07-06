/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderCreateMarketShareInput } from '@api/graphql';
import { GapFinderCreateMarketSharesService } from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateMarketSharesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateMarketSharesService,
  ) {}

  @EmitEvent('gapFinder.marketShare.created', { returnInputPayload: true })
  @ApplySchema(GapFinderMarketShareFieldSchema)
  async main(
    payload: GapFinderCreateMarketShareInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
