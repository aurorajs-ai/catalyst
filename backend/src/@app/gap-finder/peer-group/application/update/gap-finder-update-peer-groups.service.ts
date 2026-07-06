/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderUpdatePeerGroupsInput } from '@api/graphql';
import { GapFinderDrizzlePeerGroupRepository } from '@app/gap-finder/peer-group';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdatePeerGroupsService {
  constructor(private readonly repository: GapFinderDrizzlePeerGroupRepository) {}

  async main(
    payload: GapFinderUpdatePeerGroupsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
