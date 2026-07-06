/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare } from '@api/graphql';
import { GapFinderDrizzleMarketShareRepository } from '@app/gap-finder/market-share';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindMarketShareByIdService {
  constructor(private readonly repository: GapFinderDrizzleMarketShareRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderMarketShare> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
