/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup } from '@api/graphql';
import { GapFinderDrizzlePeerGroupRepository } from '@app/gap-finder/peer-group';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetPeerGroupsService {
  constructor(private readonly repository: GapFinderDrizzlePeerGroupRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
