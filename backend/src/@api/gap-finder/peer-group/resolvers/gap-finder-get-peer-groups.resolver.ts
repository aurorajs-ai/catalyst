/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup } from '@api/graphql';
import { GapFinderGetPeerGroupsHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.peerGroup.get')
export class GapFinderGetPeerGroupsResolver {
  constructor(private readonly handler: GapFinderGetPeerGroupsHandler) {}

  @Query('gapFinderGetPeerGroups')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPeerGroup[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
