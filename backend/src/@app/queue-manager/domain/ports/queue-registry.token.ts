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
 * QUEUE_RETENTION_TOKEN — DI token for the per-queue retention policy map.
 *
 * Holds a Record<string, QueueRetentionPolicy> keyed by queue name.
 * Additive: does NOT replace or modify QUEUE_NAMES_TOKEN / QUEUE_REGISTRY_AGGREGATOR_TOKEN.
 */
export const QUEUE_RETENTION_TOKEN = Symbol('QUEUE_RETENTION_TOKEN');

/**
 * QUEUE_CONCURRENCY_TOKEN — DI token for the per-queue worker concurrency map.
 *
 * Holds a Record<string, number> keyed by queue name: the `concurrency` each queue's
 * `@Processor` declares. Slots = concurrency x workers is the denominator of the load measurement.
 */
export const QUEUE_CONCURRENCY_TOKEN = Symbol('QUEUE_CONCURRENCY_TOKEN');
