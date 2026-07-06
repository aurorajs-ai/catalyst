/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderDrizzlePositionEventRepository } from '@app/gap-finder/position-event';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginatePositionEventsService {
  constructor(private readonly repository: GapFinderDrizzlePositionEventRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<GapFinderPositionEvent>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
