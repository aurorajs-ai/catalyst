/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderCreateMarketShareInput, GapFinderMarketShare } from '@api/graphql';
import {
  GapFinderCreateMarketShareService,
  GapFinderFindMarketShareByIdService,
} from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateMarketShareHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateMarketShareService,
    private readonly findByIdService: GapFinderFindMarketShareByIdService,
  ) {}

  @EmitEvent('gapFinder.marketShare.created')
  @ApplySchema(GapFinderMarketShareFieldSchema)
  async main(
    payload: GapFinderCreateMarketShareInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
