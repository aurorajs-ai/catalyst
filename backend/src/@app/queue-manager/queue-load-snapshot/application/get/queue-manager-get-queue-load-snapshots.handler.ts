/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import { QueueManagerQueueLoadSnapshot } from '@api/graphql.js';
import { QueueManagerGetQueueLoadSnapshotsService } from '@app/queue-manager/queue-load-snapshot/application/get/queue-manager-get-queue-load-snapshots.service.js';
import { QueueManagerQueueLoadSnapshotFieldSchema } from '@app/queue-manager/queue-load-snapshot/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class QueueManagerGetQueueLoadSnapshotsHandler {
  constructor(private readonly getService: QueueManagerGetQueueLoadSnapshotsService) {}

  @Format(QueueManagerQueueLoadSnapshotFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<QueueManagerQueueLoadSnapshot[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
