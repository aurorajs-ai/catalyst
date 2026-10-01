import { SeederBoundedContext, SeederPermission } from '../types/index.js';

/**
 * What a bounded context hands to IAM about itself: its bounded context and its permissions.
 *
 * A bounded context provides one instance from its own module, built from its `<bc>.seed.ts`:
 * `{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }`.
 * When IAM is installed, a collector finds every instance through Nest's `DiscoveryService` and
 * registers them at boot. Without IAM nothing collects them and they stay inert, so the declaring
 * bounded context never depends on IAM.
 *
 * Declaration or port:
 * - The bounded context only HANDS DATA and expects no answer (registration, report cubes):
 *   declare it here and let the receiver collect it.
 * - The bounded context NEEDS AN ANSWER at runtime (reading a setting, validating an account): the
 *   dependency is real. Use a port in the consumer and an adapter in the supplier.
 *
 * Collectors narrow providers with `instanceof`, so two installed copies of this package would make
 * every declaration invisible to the collector: IAM would simply end up with no bounded contexts.
 */
export class BoundedContextDeclaration {
  constructor(
    public readonly boundedContexts: SeederBoundedContext[],
    public readonly permissions: SeederPermission[],
  ) {}
}
