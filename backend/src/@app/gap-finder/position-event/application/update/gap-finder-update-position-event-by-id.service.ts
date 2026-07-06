/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderUpdatePositionEventByIdInput } from '@api/graphql';
import { GapFinderDrizzlePositionEventRepository } from '@app/gap-finder/position-event';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdatePositionEventByIdService {
  constructor(private readonly repository: GapFinderDrizzlePositionEventRepository) {}

  async main(
    payload: GapFinderUpdatePositionEventByIdInput,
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
