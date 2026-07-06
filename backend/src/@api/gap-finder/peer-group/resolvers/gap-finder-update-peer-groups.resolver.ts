/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup, GapFinderUpdatePeerGroupsInput } from '@api/graphql';
import { GapFinderUpdatePeerGroupsHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.peerGroup.update')
export class GapFinderUpdatePeerGroupsResolver {
  constructor(private readonly handler: GapFinderUpdatePeerGroupsHandler) {}

  @Mutation('gapFinderUpdatePeerGroups')
  async main(
    @Args('payload') payload: GapFinderUpdatePeerGroupsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPeerGroup[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
