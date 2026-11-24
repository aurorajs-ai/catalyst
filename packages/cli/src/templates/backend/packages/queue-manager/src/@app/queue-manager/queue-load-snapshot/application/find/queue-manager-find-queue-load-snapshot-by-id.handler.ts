/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import { QueueManagerQueueLoadSnapshot } from '@api/graphql.js';
import { QueueManagerFindQueueLoadSnapshotByIdService } from '@app/queue-manager/queue-load-snapshot/application/find/queue-manager-find-queue-load-snapshot-by-id.service.js';
import { QueueManagerQueueLoadSnapshotFieldSchema } from '@app/queue-manager/queue-load-snapshot/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class QueueManagerFindQueueLoadSnapshotByIdHandler {
  constructor(private readonly findByIdService: QueueManagerFindQueueLoadSnapshotByIdService) {}

  @Format(QueueManagerQueueLoadSnapshotFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<QueueManagerQueueLoadSnapshot> {
    const queueLoadSnapshot = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!queueLoadSnapshot) {
      throw new NotFoundException(`QueueManagerQueueLoadSnapshot with id: ${id}, not found`);
    }

    return queueLoadSnapshot;
  }
}
