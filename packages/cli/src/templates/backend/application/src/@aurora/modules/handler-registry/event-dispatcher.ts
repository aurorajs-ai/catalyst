import { Injectable } from '@nestjs/common';
import { KeyedHandlerRegistry } from './keyed-handler-registry.js';

/**
 * Contract for any handler that participates in single-method fan-out dispatch.
 *
 * `P` is the payload type; it defaults to `unknown` so callers that do not
 * care about the payload type can implement `Dispatchable` without a type arg.
 */
export interface Dispatchable<P = unknown> {
  handle(payload: P): Promise<void>;
}

/**
 * Convenience dispatcher for the single-method fan-out case.
 *
 * Resolves all `Dispatchable` handlers registered under `key` from the
 * `KeyedHandlerRegistry` and calls `handle(payload)` on each one in
 * registration order (sequential, fail-fast).
 *
 * Design decisions (final — do not reopen):
 *   - `dispatch` returns `Promise<void>`. No result collection. Returning
 *     results would couple callers to the count/order of an open fan-out set.
 *   - Sequential `for...of await`, NOT `Promise.all`. Fail-fast on the first
 *     rejection; parallel execution would complicate error attribution.
 *   - Unknown key → resolveAll returns [] → zero iterations, no throw.
 */
@Injectable()
export class EventDispatcher {
  constructor(private readonly registry: KeyedHandlerRegistry<Dispatchable>) {}

  async dispatch<P>(key: string, payload: P): Promise<void> {
    for (const handler of this.registry.resolveAll(key) as Dispatchable<P>[]) {
      await handler.handle(payload);
    }
  }
}
