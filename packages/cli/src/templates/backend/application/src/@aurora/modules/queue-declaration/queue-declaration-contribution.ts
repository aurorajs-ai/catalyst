import type { QueueDeclaration } from './queue-declaration.types.js';

/**
 * Marker class that `QueueDeclarationModule.forFeature(queues)` provides to carry the queues of one
 * bounded context. A collector (queue-manager) walks `DiscoveryService.getProviders()` and keeps
 * every instance of this class. It is a class, not a string token, so `instanceof` has a type to
 * narrow on (same reason as `ReportCubeContribution`).
 *
 * HR-PORTS-001 COMPLY: no imports from @app, @api, @bridges or @config.
 */
export class QueueDeclarationContribution {
  constructor(readonly queues: readonly QueueDeclaration[]) {}
}
