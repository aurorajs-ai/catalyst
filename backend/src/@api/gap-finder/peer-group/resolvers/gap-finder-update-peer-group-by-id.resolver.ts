/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup, GapFinderUpdatePeerGroupByIdInput } from '@api/graphql';
import { GapFinderUpdatePeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.peerGroup.update')
export class GapFinderUpdatePeerGroupByIdResolver {
  constructor(private readonly handler: GapFinderUpdatePeerGroupByIdHandler) {}

  @Mutation('gapFinderUpdatePeerGroupById')
  async main(
    @Args('payload') payload: GapFinderUpdatePeerGroupByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPeerGroup> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
