/**
 * @aurora-catalyst-generated
 * @source blueprint/queue-manager/queue-load-snapshot.module.yaml
 */
import {
  QueueManagerCreateQueueLoadSnapshotInput,
  QueueManagerQueueLoadSnapshot,
} from '@api/graphql.js';
import { QueueManagerCreateQueueLoadSnapshotService } from '@app/queue-manager/queue-load-snapshot/application/create/queue-manager-create-queue-load-snapshot.service.js';
import { QueueManagerFindQueueLoadSnapshotByIdService } from '@app/queue-manager/queue-load-snapshot/application/find/queue-manager-find-queue-load-snapshot-by-id.service.js';
import { QueueManagerQueueLoadSnapshotFieldSchema } from '@app/queue-manager/queue-load-snapshot/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class QueueManagerCreateQueueLoadSnapshotHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: QueueManagerCreateQueueLoadSnapshotService,
    private readonly findByIdService: QueueManagerFindQueueLoadSnapshotByIdService,
  ) {}

  @EmitEvent('queueManager.queueLoadSnapshot.created')
  @ApplySchema({ schema: QueueManagerQueueLoadSnapshotFieldSchema, operation: 'create' })
  async main(
    payload: QueueManagerCreateQueueLoadSnapshotInput,
    handlerMeta?: HandlerMeta,
  ): Promise<QueueManagerQueueLoadSnapshot> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
