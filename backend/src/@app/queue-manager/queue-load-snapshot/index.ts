/**
 * @aurora-catalyst-generated
 * @source cliter/queue-manager/queue-load-snapshot.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { QueueManagerDrizzleQueueLoadSnapshotRepository } from './infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.repository.js';
export { queueManagerQueueLoadSnapshotTable } from './infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.schema.js';

// 3 - import services
import { QueueManagerCreateQueueLoadSnapshotService } from './application/create/queue-manager-create-queue-load-snapshot.service.js';
import { QueueManagerFindQueueLoadSnapshotService } from './application/find/queue-manager-find-queue-load-snapshot.service.js';
import { QueueManagerGetQueueLoadSnapshotsService } from './application/get/queue-manager-get-queue-load-snapshots.service.js';

// 4 - import handlers
import { QueueManagerCreateQueueLoadSnapshotHandler } from './application/create/queue-manager-create-queue-load-snapshot.handler.js';
import { QueueManagerFindQueueLoadSnapshotHandler } from './application/find/queue-manager-find-queue-load-snapshot.handler.js';
import { QueueManagerGetQueueLoadSnapshotsHandler } from './application/get/queue-manager-get-queue-load-snapshots.handler.js';

// 5 - export services
export {
  QueueManagerCreateQueueLoadSnapshotService,
  QueueManagerFindQueueLoadSnapshotService,
  QueueManagerGetQueueLoadSnapshotsService,
};

// 6 - export handlers
export {
  QueueManagerCreateQueueLoadSnapshotHandler,
  QueueManagerFindQueueLoadSnapshotHandler,
  QueueManagerGetQueueLoadSnapshotsHandler,
};

export const QueueManagerQueueLoadSnapshotHandlers = [
  QueueManagerCreateQueueLoadSnapshotHandler,
  QueueManagerGetQueueLoadSnapshotsHandler,
  QueueManagerFindQueueLoadSnapshotHandler,
];

export const QueueManagerQueueLoadSnapshotServices = [
  QueueManagerCreateQueueLoadSnapshotService,
  QueueManagerGetQueueLoadSnapshotsService,
  QueueManagerFindQueueLoadSnapshotService,
];
