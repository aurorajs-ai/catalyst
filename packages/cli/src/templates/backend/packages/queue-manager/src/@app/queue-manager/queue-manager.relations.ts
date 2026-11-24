/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager
 */
import { queueManagerQueueLoadSnapshotTable } from '@app/queue-manager/queue-load-snapshot/index.js';
import { defineRelations } from 'drizzle-orm';

export const queueManagerSchema = {
  queueManagerQueueLoadSnapshot: queueManagerQueueLoadSnapshotTable,
};

export const queueManagerRelations = defineRelations(queueManagerSchema, () => ({
  queueManagerQueueLoadSnapshot: {},
}));
