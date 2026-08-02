/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare, GapFinderUpdateMarketShareByIdInput } from '@api/graphql';
import {
  GapFinderFindMarketShareByIdService,
  GapFinderUpdateMarketShareByIdService,
} from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateMarketShareByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateMarketShareByIdService,
    private readonly findByIdService: GapFinderFindMarketShareByIdService,
  ) {}

  @EmitEvent('gapFinder.marketShare.updated')
  @ApplySchema(GapFinderMarketShareFieldSchema)
  async main(
    payload: GapFinderUpdateMarketShareByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare> {
    const marketShare = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!marketShare) {
      throw new NotFoundException(`GapFinderMarketShare with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, marketShare);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
