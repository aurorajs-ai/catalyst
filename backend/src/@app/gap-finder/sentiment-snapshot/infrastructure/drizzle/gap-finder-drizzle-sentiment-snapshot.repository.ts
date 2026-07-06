/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  GapFinderCreateSentimentSnapshotInput,
  GapFinderSentimentSnapshot,
  GapFinderUpdateSentimentSnapshotByIdInput,
  GapFinderUpdateSentimentSnapshotsInput,
} from '@api/graphql';
import { gapFinderSentimentSnapshotTable } from '@app/gap-finder/sentiment-snapshot';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleSentimentSnapshotRepository extends DrizzleCatalystRepository<
  typeof gapFinderSentimentSnapshotTable.$inferSelect,
  GapFinderSentimentSnapshot,
  GapFinderCreateSentimentSnapshotInput,
  GapFinderUpdateSentimentSnapshotByIdInput,
  GapFinderUpdateSentimentSnapshotsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderSentimentSnapshotTable;
    this.queryKey = 'gapFinderSentimentSnapshot';
    this.aggregateName = 'GapFinderSentimentSnapshot';
  }
}
