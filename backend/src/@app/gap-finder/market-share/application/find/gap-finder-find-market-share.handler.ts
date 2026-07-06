/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import { GapFinderFindMarketShareService } from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindMarketShareHandler {
  constructor(private readonly findService: GapFinderFindMarketShareService) {}

  @Format(GapFinderMarketShareFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare> {
    const marketShare = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!marketShare) {
      throw new NotFoundException(`GapFinderMarketShare not found`);
    }

    return marketShare;
  }
}
