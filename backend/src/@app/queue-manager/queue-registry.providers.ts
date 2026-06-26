/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that wires
 * QUEUE_NAMES_TOKEN (value: [SAP_SYNC_QUEUE]) and QUEUE_REGISTRY_AGGREGATOR_TOKEN
 * (factory: deduped string[]).
 *
 * Lives at application level (@app/queue-manager/) rather than inside domain/ports/
 * so that the domain layer stays framework-agnostic (no NestJS Provider or @config/bullmq
 * imports in domain code).
 *
 * Both QueueManagerModule and the registry spec import from here so a single
 * declaration keeps them structurally coupled: any change to the wiring breaks
 * both the module (runtime) and the spec (compile-time) at the same time.
 *
 * The spec imports from this path directly (not from the @api module chain) to
 * avoid pulling in @aurora/decorators → jwks-rsa (ESM) which crashes ts-jest.
 */
import { SAP_SYNC_QUEUE } from '@config/bullmq/sap-queue.constants';
import { Provider } from '@nestjs/common';
import { QUEUE_NAMES_TOKEN, QUEUE_REGISTRY_AGGREGATOR_TOKEN } from './domain/ports';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [SAP_SYNC_QUEUE] },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
];
