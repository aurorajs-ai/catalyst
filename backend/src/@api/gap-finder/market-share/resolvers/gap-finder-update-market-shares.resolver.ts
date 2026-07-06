/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare, GapFinderUpdateMarketSharesInput } from '@api/graphql';
import { GapFinderUpdateMarketSharesHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.marketShare.update')
export class GapFinderUpdateMarketSharesResolver {
  constructor(private readonly handler: GapFinderUpdateMarketSharesHandler) {}

  @Mutation('gapFinderUpdateMarketShares')
  async main(
    @Args('payload') payload: GapFinderUpdateMarketSharesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderMarketShare[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
