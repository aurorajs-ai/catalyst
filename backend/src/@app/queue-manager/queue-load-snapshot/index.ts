/**
 * @aurora-catalyst-generated
 * @source cliter/queue-manager/queue-load-snapshot.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export {
  QUEUE_LOAD_HISTORY_RESOLUTION,
  QueueManagerDrizzleQueueLoadSnapshotRepository,
  type QueueLoadHistoryQuery,
  type QueueLoadHistoryResolution,
  type QueueLoadHistoryRow,
} from './infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.repository.js';
export { queueManagerQueueLoadSnapshotTable } from './infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.schema.js';

// 3 - import services
import { QueueManagerCreateQueueLoadSnapshotService } from './application/create/queue-manager-create-queue-load-snapshot.service.js';
import { QueueManagerFindQueueLoadSnapshotByIdService } from './application/find/queue-manager-find-queue-load-snapshot-by-id.service.js';
import { QueueManagerFindQueueLoadSnapshotService } from './application/find/queue-manager-find-queue-load-snapshot.service.js';
import { QueueManagerGetQueueLoadSnapshotsService } from './application/get/queue-manager-get-queue-load-snapshots.service.js';

// 4 - import handlers
import { QueueManagerCreateQueueLoadSnapshotHandler } from './application/create/queue-manager-create-queue-load-snapshot.handler.js';
import { QueueManagerFindQueueLoadSnapshotByIdHandler } from './application/find/queue-manager-find-queue-load-snapshot-by-id.handler.js';
import { QueueManagerFindQueueLoadSnapshotHandler } from './application/find/queue-manager-find-queue-load-snapshot.handler.js';
import { QueueManagerGetQueueLoadSnapshotsHandler } from './application/get/queue-manager-get-queue-load-snapshots.handler.js';

// 5 - export services
export {
  QueueManagerCreateQueueLoadSnapshotService,
  QueueManagerFindQueueLoadSnapshotByIdService,
  QueueManagerFindQueueLoadSnapshotService,
  QueueManagerGetQueueLoadSnapshotsService,
};

// 6 - export handlers
export {
  QueueManagerCreateQueueLoadSnapshotHandler,
  QueueManagerFindQueueLoadSnapshotByIdHandler,
  QueueManagerFindQueueLoadSnapshotHandler,
  QueueManagerGetQueueLoadSnapshotsHandler,
};

// Manually maintained: the generated arrays omit the find-by-id pair, which the create handler
// injects, so the module failed to boot ("Nest can't resolve dependencies").
export const QueueManagerQueueLoadSnapshotHandlers = [
  QueueManagerCreateQueueLoadSnapshotHandler,
  QueueManagerGetQueueLoadSnapshotsHandler,
  QueueManagerFindQueueLoadSnapshotHandler,
  QueueManagerFindQueueLoadSnapshotByIdHandler,
];

export const QueueManagerQueueLoadSnapshotServices = [
  QueueManagerCreateQueueLoadSnapshotService,
  QueueManagerGetQueueLoadSnapshotsService,
  QueueManagerFindQueueLoadSnapshotService,
  QueueManagerFindQueueLoadSnapshotByIdService,
];
