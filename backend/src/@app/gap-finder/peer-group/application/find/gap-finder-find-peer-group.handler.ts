/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup } from '@api/graphql';
import { GapFinderFindPeerGroupService } from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindPeerGroupHandler {
  constructor(private readonly findService: GapFinderFindPeerGroupService) {}

  @Format(GapFinderPeerGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup> {
    const peerGroup = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!peerGroup) {
      throw new NotFoundException(`GapFinderPeerGroup not found`);
    }

    return peerGroup;
  }
}
