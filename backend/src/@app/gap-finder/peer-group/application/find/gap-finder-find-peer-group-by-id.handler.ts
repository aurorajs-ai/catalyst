/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup } from '@api/graphql';
import { GapFinderFindPeerGroupByIdService } from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindPeerGroupByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindPeerGroupByIdService) {}

  @Format(GapFinderPeerGroupFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup> {
    const peerGroup = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!peerGroup) {
      throw new NotFoundException(`GapFinderPeerGroup with id: ${id}, not found`);
    }

    return peerGroup;
  }
}
