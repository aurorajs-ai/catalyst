/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderUpdatePeerGroupByIdInput } from '@api/graphql';
import { GapFinderDrizzlePeerGroupRepository } from '@app/gap-finder/peer-group';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdatePeerGroupByIdService {
  constructor(private readonly repository: GapFinderDrizzlePeerGroupRepository) {}

  async main(
    payload: GapFinderUpdatePeerGroupByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
