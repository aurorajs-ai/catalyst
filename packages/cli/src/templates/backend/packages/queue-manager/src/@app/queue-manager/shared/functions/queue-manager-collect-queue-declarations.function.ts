import type { QueueDeclaration } from '@aurora/modules/queue-declaration/index.js';
import { QueueDeclarationContribution } from '@aurora/modules/queue-declaration/index.js';

/**
 * Flattens the queues of every `QueueDeclarationContribution` found among the discovered provider
 * instances. Two declarations of one name (same or different bounded context) would share one
 * Redis queue and two workers, so the boot fails instead of deduplicating silently.
 */
export function queueManagerCollectQueueDeclarations(
  instances: readonly unknown[],
): QueueDeclaration[] {
  const queues = instances
    .filter((instance) => instance instanceof QueueDeclarationContribution)
    .flatMap((contribution) => contribution.queues);

  const seen = new Set<string>();
  for (const { name } of queues) {
    if (seen.has(name)) {
      throw new Error(
        `Queue "${name}" is declared more than once. Queue names must be unique across the application.`,
      );
    }
    seen.add(name);
  }

  return queues;
}
