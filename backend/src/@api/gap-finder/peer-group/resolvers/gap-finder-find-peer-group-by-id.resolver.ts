/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup } from '@api/graphql';
import { GapFinderFindPeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.peerGroup.get')
export class GapFinderFindPeerGroupByIdResolver {
  constructor(private readonly handler: GapFinderFindPeerGroupByIdHandler) {}

  @Query('gapFinderFindPeerGroupById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPeerGroup> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
