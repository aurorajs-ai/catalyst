/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that builds the inspectable-queue
 * registry from the queues bounded contexts declare with `QueueDeclarationModule.forFeature`.
 *
 * QUEUE_DECLARATIONS_TOKEN is collected through `DiscoveryService` (it sees every `useValue`
 * contribution at DI time, whatever the import order). From it the registry derives:
 * - QUEUE_NAMES_TOKEN: every declared queue name.
 * - QUEUE_REGISTRY_AGGREGATOR_TOKEN: the deduplicated name list the consumers inject.
 * - QUEUE_RETENTION_TOKEN: queue name -> completed/failed retention policy.
 * - QUEUE_CONCURRENCY_TOKEN: queue name -> the `concurrency` its workers run with.
 *
 * Lives at application level (@app/queue-manager/) rather than inside domain/ports/ so that the
 * domain layer stays framework-agnostic (no NestJS Provider in domain code).
 *
 * Both QueueManagerModule and the registry spec import from here so a single declaration keeps
 * them structurally coupled: any change to the wiring breaks both the module (runtime) and the
 * spec (compile-time) at the same time. The module that uses it must import `DiscoveryModule`.
 */
import type { QueueDeclaration } from '@aurora/modules/queue-declaration/index.js';
import { Provider } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';

import type { QueueRetentionPolicy } from './domain/ports/index.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_DECLARATIONS_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports/index.js';
import { queueManagerCollectQueueDeclarations } from './shared/functions/index.js';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  {
    provide: QUEUE_DECLARATIONS_TOKEN,
    useFactory: (discovery: DiscoveryService): QueueDeclaration[] =>
      queueManagerCollectQueueDeclarations(
        discovery.getProviders().map((wrapper) => wrapper.instance),
      ),
    inject: [DiscoveryService],
  },
  {
    provide: QUEUE_NAMES_TOKEN,
    useFactory: (declarations: QueueDeclaration[]) => declarations.map(({ name }) => name),
    inject: [QUEUE_DECLARATIONS_TOKEN],
  },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
  {
    provide: QUEUE_RETENTION_TOKEN,
    useFactory: (declarations: QueueDeclaration[]) =>
      Object.fromEntries(
        declarations.map(({ name, retention }) => [name, retention] as const),
      ) satisfies Record<string, QueueRetentionPolicy>,
    inject: [QUEUE_DECLARATIONS_TOKEN],
  },
  {
    provide: QUEUE_CONCURRENCY_TOKEN,
    useFactory: (declarations: QueueDeclaration[]) =>
      Object.fromEntries(
        declarations.map(({ name, concurrency }) => [name, concurrency] as const),
      ) satisfies Record<string, number>,
    inject: [QUEUE_DECLARATIONS_TOKEN],
  },
];
