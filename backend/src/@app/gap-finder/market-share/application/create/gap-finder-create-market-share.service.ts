/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderCreateMarketShareInput } from '@api/graphql';
import { GapFinderDrizzleMarketShareRepository } from '@app/gap-finder/market-share';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateMarketShareService {
  constructor(private readonly repository: GapFinderDrizzleMarketShareRepository) {}

  async main(payload: GapFinderCreateMarketShareInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
