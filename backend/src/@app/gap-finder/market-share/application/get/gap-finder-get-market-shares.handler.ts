/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import { GapFinderGetMarketSharesService } from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetMarketSharesHandler {
  constructor(private readonly getService: GapFinderGetMarketSharesService) {}

  @Format(GapFinderMarketShareFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
