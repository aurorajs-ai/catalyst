import { randomUUID } from 'node:crypto';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from './request-context.js';

/**
 * Runs a scheduled method (`@Cron`, `@Interval`) inside a new context whose actor is the declared
 * system actor, with no tenants and a new correlation id per execution. Applied by hand to each
 * scheduled method: the framework never wraps one that declares nothing.
 *
 * `@nestjs/schedule` reads its metadata from the method function, so the wrapper copies every own
 * metadata key of the original onto itself: without it a `@Cron` applied before this decorator
 * would be hidden and the schedule would silently never run. Decorator order does not matter.
 *
 * @param systemActorId `<bounded-context>.<job>`, e.g. `o-auth.token-retention`.
 */
export function WithSystemContext(systemActorId: string): MethodDecorator {
  return function (_target, _propertyKey, descriptor: PropertyDescriptor) {
    const original = descriptor.value;

    const wrapper = function (this: unknown, ...args: unknown[]) {
      return RequestContext.run(
        {
          correlationId: randomUUID(),
          actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: systemActorId },
          impersonatedBy: null,
          tenants: [],
        },
        () => original.apply(this, args),
      );
    };

    for (const key of Reflect.getOwnMetadataKeys(original)) {
      Reflect.defineMetadata(key, Reflect.getOwnMetadata(key, original), wrapper);
    }

    descriptor.value = wrapper;
    return descriptor;
  };
}
