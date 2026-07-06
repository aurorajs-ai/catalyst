/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderCreateMarketShareInput } from '@api/graphql';
import { GapFinderCreateMarketSharesHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.marketShare.create')
export class GapFinderCreateMarketSharesResolver {
  constructor(private readonly handler: GapFinderCreateMarketSharesHandler) {}

  @Mutation('gapFinderCreateMarketShares')
  async main(
    @Args('payload') payload: GapFinderCreateMarketShareInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
