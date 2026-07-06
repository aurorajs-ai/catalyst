/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import { GapFinderFindMarketShareByIdService } from '@app/gap-finder/market-share';
import { GapFinderMarketShareFieldSchema } from '@app/gap-finder/market-share/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindMarketShareByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindMarketShareByIdService) {}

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

    return marketShare;
  }
}
