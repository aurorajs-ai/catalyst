export const HANDLER_KEYS = Symbol('handler-keys');

/**
 * Marks a NestJS provider as a handler for one or more keys.
 *
 * Supports both variadic keys and stacked decorator calls:
 *   @Handler('key.a', 'key.b')          // variadic — both keys in one call
 *   @Handler('key.b') @Handler('key.a') // stacked  — two separate calls
 *
 * The decorator ACCUMULATES keys: if a previous @Handler call already wrote
 * metadata on the target, the new keys are merged in rather than overwriting.
 * A naive Reflect.defineMetadata would overwrite on every stacked call and
 * silently drop all but the innermost (last-applied) decorator.
 */
export function Handler(...keys: string[]): ClassDecorator {
  return (target: object): void => {
    const existing: string[] = Reflect.getMetadata(HANDLER_KEYS, target) ?? [];
    const merged = [...existing, ...keys];
    Reflect.defineMetadata(HANDLER_KEYS, merged, target);
  };
}
