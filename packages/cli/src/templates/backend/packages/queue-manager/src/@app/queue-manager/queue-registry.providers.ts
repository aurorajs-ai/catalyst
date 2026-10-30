/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that wires
 * QUEUE_NAMES_TOKEN, QUEUE_REGISTRY_AGGREGATOR_TOKEN (factory: deduped string[]),
 * QUEUE_RETENTION_TOKEN (Record<string, QueueRetentionPolicy>) and
 * QUEUE_CONCURRENCY_TOKEN (Record<string, number>: the concurrency each worker declares).
 *
 * The registry ships EMPTY: queue-manager is the inspectable-queue registry owner
 * but stays agnostic of which queues exist. The application (or a BC such as a SAP
 * integration) contributes its own queue names and retention policies on top of
 * this baseline, so the package compiles and boots standalone with zero queues.
 *
 * Lives at application level (@app/queue-manager/) rather than inside domain/ports/
 * so the domain layer stays framework-agnostic (no NestJS Provider import in
 * domain code).
 *
 * Both QueueManagerModule and any registry wiring spec import from here so a single
 * declaration keeps them structurally coupled.
 */
import { Provider } from '@nestjs/common';
import type { QueueRetentionPolicy } from './domain/ports/index.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports/index.js';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [] as string[] },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
  {
    provide: QUEUE_RETENTION_TOKEN,
    useValue: {} satisfies Record<string, QueueRetentionPolicy>,
  },
  {
    provide: QUEUE_CONCURRENCY_TOKEN,
    useValue: {} satisfies Record<string, number>,
  },
];
