/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import {
  GapFinderCreatePositionEventInput,
  GapFinderPositionEvent,
  GapFinderUpdatePositionEventByIdInput,
  GapFinderUpdatePositionEventsInput,
} from '@api/graphql';
import { gapFinderPositionEventTable } from '@app/gap-finder/position-event';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzlePositionEventRepository extends DrizzleCatalystRepository<
  typeof gapFinderPositionEventTable.$inferSelect,
  GapFinderPositionEvent,
  GapFinderCreatePositionEventInput,
  GapFinderUpdatePositionEventByIdInput,
  GapFinderUpdatePositionEventsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderPositionEventTable;
    this.queryKey = 'gapFinderPositionEvent';
    this.aggregateName = 'GapFinderPositionEvent';
  }
}
