/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShare, GapFinderUpdateMarketShareByIdInput } from '@api/graphql';
import { GapFinderUpdateMarketShareByIdHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.marketShare.update')
export class GapFinderUpdateMarketShareByIdResolver {
  constructor(private readonly handler: GapFinderUpdateMarketShareByIdHandler) {}

  @Mutation('gapFinderUpdateMarketShareById')
  async main(
    @Args('payload') payload: GapFinderUpdateMarketShareByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderMarketShare> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
