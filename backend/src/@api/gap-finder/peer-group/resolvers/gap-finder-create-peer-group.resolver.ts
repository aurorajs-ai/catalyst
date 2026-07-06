/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCreatePeerGroupInput, GapFinderPeerGroup } from '@api/graphql';
import { GapFinderCreatePeerGroupHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.peerGroup.create')
export class GapFinderCreatePeerGroupResolver {
  constructor(private readonly handler: GapFinderCreatePeerGroupHandler) {}

  @Mutation('gapFinderCreatePeerGroup')
  async main(
    @Args('payload') payload: GapFinderCreatePeerGroupInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPeerGroup> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
