/**
 * QUEUE_NAMES_TOKEN — DI token for the registered queue names list.
 *
 * Design D4: each BC explicitly contributes its queue name(s) to this token so
 * the queue-manager panel enumerates only registered queues (no Redis key-scanning).
 *
 * Registration pattern per BC:
 *   { provide: QUEUE_NAMES_TOKEN, useValue: ['my-queue-name'] }
 *
 * The QueueManagerModule aggregates all registrations into a flat string array
 * via the QUEUE_REGISTRY_AGGREGATOR_TOKEN. Inject that token in the adapter:
 *   @Inject(QUEUE_REGISTRY_AGGREGATOR_TOKEN) private readonly queueNames: string[]
 */
export const QUEUE_NAMES_TOKEN = Symbol('QUEUE_NAMES_TOKEN');

/**
 * QUEUE_REGISTRY_AGGREGATOR_TOKEN — the flattened, deduplicated list of all
 * registered queue names, assembled by QueueManagerModule.forRoot().
 */
export const QUEUE_REGISTRY_AGGREGATOR_TOKEN = Symbol('QUEUE_REGISTRY_AGGREGATOR_TOKEN');
