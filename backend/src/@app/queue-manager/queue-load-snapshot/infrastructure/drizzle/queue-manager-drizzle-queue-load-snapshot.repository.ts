/**
 * @aurora-catalyst-generated
 * @source cliter/queue-manager/queue-load-snapshot.aurora.yaml
 */
import {
  QueueManagerCreateQueueLoadSnapshotInput,
  QueueManagerQueueLoadSnapshot,
  QueueManagerUpdateQueueLoadSnapshotByIdInput,
  QueueManagerUpdateQueueLoadSnapshotsInput,
} from '@api/graphql.js';
import { queueManagerQueueLoadSnapshotTable } from '@app/queue-manager/queue-load-snapshot/infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class QueueManagerDrizzleQueueLoadSnapshotRepository extends DrizzleCatalystRepository<
  typeof queueManagerQueueLoadSnapshotTable.$inferSelect,
  QueueManagerQueueLoadSnapshot,
  QueueManagerCreateQueueLoadSnapshotInput,
  QueueManagerUpdateQueueLoadSnapshotByIdInput,
  QueueManagerUpdateQueueLoadSnapshotsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = queueManagerQueueLoadSnapshotTable;
    this.queryKey = 'queueManagerQueueLoadSnapshot';
    this.aggregateName = 'QueueManagerQueueLoadSnapshot';
  }
}
