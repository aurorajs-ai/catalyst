/**
 * @aurora-catalyst-generated
 * @source cliter/queue-manager/queue-load-snapshot.aurora.yaml
 */
import { QueueManagerCreateQueueLoadSnapshotInput } from '@api/graphql.js';
import { QueueManagerDrizzleQueueLoadSnapshotRepository } from '@app/queue-manager/queue-load-snapshot/infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class QueueManagerCreateQueueLoadSnapshotService {
  constructor(private readonly repository: QueueManagerDrizzleQueueLoadSnapshotRepository) {}

  async main(
    payload: QueueManagerCreateQueueLoadSnapshotInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
