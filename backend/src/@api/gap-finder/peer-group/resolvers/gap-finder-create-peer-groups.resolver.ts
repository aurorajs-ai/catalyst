/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCreatePeerGroupInput } from '@api/graphql';
import { GapFinderCreatePeerGroupsHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.peerGroup.create')
export class GapFinderCreatePeerGroupsResolver {
  constructor(private readonly handler: GapFinderCreatePeerGroupsHandler) {}

  @Mutation('gapFinderCreatePeerGroups')
  async main(
    @Args('payload') payload: GapFinderCreatePeerGroupInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
