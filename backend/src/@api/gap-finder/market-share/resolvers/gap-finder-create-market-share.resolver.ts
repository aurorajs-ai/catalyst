/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderCreateMarketShareInput, GapFinderMarketShare } from '@api/graphql';
import { GapFinderCreateMarketShareHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.marketShare.create')
export class GapFinderCreateMarketShareResolver {
  constructor(private readonly handler: GapFinderCreateMarketShareHandler) {}

  @Mutation('gapFinderCreateMarketShare')
  async main(
    @Args('payload') payload: GapFinderCreateMarketShareInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderMarketShare> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
