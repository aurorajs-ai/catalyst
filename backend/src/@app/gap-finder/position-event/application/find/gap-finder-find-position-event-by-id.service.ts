/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderDrizzlePositionEventRepository } from '@app/gap-finder/position-event';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindPositionEventByIdService {
  constructor(private readonly repository: GapFinderDrizzlePositionEventRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPositionEvent> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
