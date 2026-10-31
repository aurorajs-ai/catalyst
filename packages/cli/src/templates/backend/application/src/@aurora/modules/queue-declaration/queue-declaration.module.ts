import { DynamicModule, Module } from '@nestjs/common';
import { QueueDeclarationContribution } from './queue-declaration-contribution.js';
import type { QueueDeclaration } from './queue-declaration.types.js';

/**
 * Data-only declaration of the BullMQ queues a bounded context owns. It opens no connection,
 * registers no queue and starts no worker: a declaration nothing collects stays inert.
 */
@Module({})
export class QueueDeclarationModule {
  /**
   * Imported by the queue module of each bounded context.
   *
   * @param queues - Static data known when the module is defined: the contribution is provided
   *   with `useValue` because discovery only sees instances that exist at scan time.
   */
  static forFeature(queues: readonly QueueDeclaration[]): DynamicModule {
    return {
      module: QueueDeclarationModule,
      providers: [
        {
          provide: QueueDeclarationContribution,
          useValue: new QueueDeclarationContribution(queues),
        },
      ],
    };
  }
}
