/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import { QueueManagerQueueLoadSnapshot } from '@api/graphql.js';
import { QueueManagerFindQueueLoadSnapshotService } from '@app/queue-manager/queue-load-snapshot/application/find/queue-manager-find-queue-load-snapshot.service.js';
import { QueueManagerQueueLoadSnapshotFieldSchema } from '@app/queue-manager/queue-load-snapshot/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class QueueManagerFindQueueLoadSnapshotHandler {
  constructor(private readonly findService: QueueManagerFindQueueLoadSnapshotService) {}

  @Format(QueueManagerQueueLoadSnapshotFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<QueueManagerQueueLoadSnapshot> {
    const queueLoadSnapshot = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!queueLoadSnapshot) {
      throw new NotFoundException(`QueueManagerQueueLoadSnapshot not found`);
    }

    return queueLoadSnapshot;
  }
}
