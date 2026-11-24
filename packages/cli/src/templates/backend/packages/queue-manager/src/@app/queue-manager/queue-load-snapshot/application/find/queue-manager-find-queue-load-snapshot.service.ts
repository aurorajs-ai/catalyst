/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import { QueueManagerQueueLoadSnapshot } from '@api/graphql.js';
import { QueueManagerDrizzleQueueLoadSnapshotRepository } from '@app/queue-manager/queue-load-snapshot/infrastructure/drizzle/queue-manager-drizzle-queue-load-snapshot.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class QueueManagerFindQueueLoadSnapshotService {
  constructor(private readonly repository: QueueManagerDrizzleQueueLoadSnapshotRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<QueueManagerQueueLoadSnapshot> {
    const queueLoadSnapshot = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return queueLoadSnapshot;
  }
}
