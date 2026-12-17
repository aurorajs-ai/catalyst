/**
 * Shared e2e fixture: runs `fn` inside an open system request context.
 *
 * A spec that calls a handler, a service or a repository directly skips the HTTP middleware that
 * opens the context, and every audited write reads that context before it writes (D10), so it
 * would fail with `RequestContextNotOpenError`. Test support, not production code: production
 * entry points open their own context (middleware, `@WithSystemContext`, `runFromJob`).
 */
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { randomUUID } from 'node:crypto';

export function inSystemContext<T>(fn: () => T, actorId = 'e2e.fixture'): T {
  return RequestContext.run(
    {
      correlationId: randomUUID(),
      actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: actorId },
      impersonatedBy: null,
      tenants: [],
    },
    fn,
  );
}
