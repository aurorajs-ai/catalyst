import {
  QueueManagerDrizzleQueueLoadSnapshotRepository,
  QueueManagerQueueLoadSnapshotHandlers,
  QueueManagerQueueLoadSnapshotServices,
} from './queue-load-snapshot/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager
 */
export const QueueManagerHandlers = [...QueueManagerQueueLoadSnapshotHandlers];
export const QueueManagerServices = [...QueueManagerQueueLoadSnapshotServices];
export const QueueManagerRepositories = [QueueManagerDrizzleQueueLoadSnapshotRepository];
