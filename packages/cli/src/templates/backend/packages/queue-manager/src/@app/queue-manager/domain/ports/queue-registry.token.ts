/**
 * QUEUE_DECLARATIONS_TOKEN — DI token for every queue declaration the installed bounded contexts
 * contribute through `QueueDeclarationModule.forFeature`, collected at boot by `DiscoveryService`.
 * The other registry tokens are derived from it.
 */
export const QUEUE_DECLARATIONS_TOKEN = Symbol('QUEUE_DECLARATIONS_TOKEN');

/**
 * QUEUE_NAMES_TOKEN — DI token for the list of inspectable queue names: the name of every declared
 * queue. Both this token and its consumer (QUEUE_REGISTRY_AGGREGATOR_TOKEN) are provided by
 * QueueManagerModule so NestJS can resolve the dependency at bootstrap.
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
 * Holds a Record<string, number> keyed by queue name: the `concurrency` each queue declares and
 * its workers run with. Slots = concurrency x workers is the denominator of the load measurement.
 */
export const QUEUE_CONCURRENCY_TOKEN = Symbol('QUEUE_CONCURRENCY_TOKEN');
