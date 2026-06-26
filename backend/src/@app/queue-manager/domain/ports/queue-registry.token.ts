/**
 * QUEUE_NAMES_TOKEN — DI token for the list of inspectable queue names.
 *
 * Design D4 (revised): queue-manager owns a single-source registry of inspectable
 * queue names. Currently: [SAP_SYNC_QUEUE]. Both this token and its consumer
 * (QUEUE_REGISTRY_AGGREGATOR_TOKEN) are provided by QueueManagerModule so NestJS
 * can resolve the dependency at bootstrap.
 *
 * Future work: when a second queue is added, introduce a @Global registry service
 * so each BC can contribute its own names — NestJS custom tokens have no multi:true
 * equivalent; cross-module aggregation via this token is not possible.
 */
export const QUEUE_NAMES_TOKEN = Symbol('QUEUE_NAMES_TOKEN');

/**
 * QUEUE_REGISTRY_AGGREGATOR_TOKEN — the flattened, deduplicated list of all
 * registered queue names, assembled by QueueManagerModule.
 *
 * Inject this token in the adapter:
 *   @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) private readonly queueNames: string[]
 */
export const QUEUE_REGISTRY_AGGREGATOR_TOKEN = Symbol('QUEUE_REGISTRY_AGGREGATOR_TOKEN');

/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that wires
 * QUEUE_NAMES_TOKEN (value: [SAP_SYNC_QUEUE]) and QUEUE_REGISTRY_AGGREGATOR_TOKEN
 * (factory: deduped string[]).
 *
 * Exported here (domain/ports — no heavy imports) so:
 *   1. QueueManagerModule spreads it into its providers list.
 *   2. The registry spec imports it directly without pulling in the full
 *      @api/queue-manager module chain (which drags in @aurora/decorators →
 *      jwks-rsa ESM and crashes ts-jest).
 *
 * The two consumers are structurally coupled to this single declaration —
 * any change here propagates to both the module and the test automatically.
 */
import { SAP_SYNC_QUEUE } from '@config/bullmq';
import { Provider } from '@nestjs/common';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [SAP_SYNC_QUEUE] },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
];
