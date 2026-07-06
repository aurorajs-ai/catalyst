/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import {
  GapFinderDeleteMarketSharesService,
  GapFinderGetMarketSharesService,
} from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteMarketSharesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteMarketSharesService,
    private readonly getService: GapFinderGetMarketSharesService,
  ) {}

  @EmitEvent('gapFinder.marketShare.deleted')
  @Format(GapFinderMarketShareFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare[]> {
    const marketShares = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return marketShares;
  }
}
