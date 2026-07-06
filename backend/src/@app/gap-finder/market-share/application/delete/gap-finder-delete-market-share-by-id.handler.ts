/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import {
  GapFinderDeleteMarketShareByIdService,
  GapFinderFindMarketShareByIdService,
} from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteMarketShareByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteMarketShareByIdService,
    private readonly findByIdService: GapFinderFindMarketShareByIdService,
  ) {}

  @EmitEvent('gapFinder.marketShare.deleted')
  @Format(GapFinderMarketShareFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare> {
    const marketShare = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!marketShare) {
      throw new NotFoundException(`GapFinderMarketShare with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return marketShare;
  }
}
