import { HandlerMeta } from '../../../domain';
import { sanitizeRecord } from '../functions/sanitize-record.function';
import { FieldSchema } from '../shared/type-handler.types';

export interface SanitizeOptions {
  schema: FieldSchema[];
  payloadIndex?: number;
}

/**
 * Method decorator that sanitizes the payload argument
 * through the type handler pipeline before the method executes.
 *
 * Automatically detects the payload shape:
 *   - Single object  → sanitizes the object
 *   - Array          → sanitizes each element (used by bulk-create handlers)
 *
 * Reads timezone from the last argument (HandlerMeta).
 *
 * @example
 * @Sanitize(IamTagFieldSchema)
 * async main(payload, meta?) { }
 *
 * @Sanitize({ schema: IamTagFieldSchema, payloadIndex: 1 })
 * async main(otherArg, payload, meta?) { }
 */
export function Sanitize(schemaOrOptions: FieldSchema[] | SanitizeOptions): MethodDecorator {
  const { schema, payloadIndex } = Array.isArray(schemaOrOptions)
    ? { schema: schemaOrOptions, payloadIndex: 0 }
    : {
        schema: schemaOrOptions.schema,
        payloadIndex: schemaOrOptions.payloadIndex ?? 0,
      };

  return function (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: unknown[]) {
      const payload = args[payloadIndex];
      const meta = args[args.length - 1] as HandlerMeta | undefined;

      if (payload === null || payload === undefined) {
        return originalMethod.apply(this, args);
      }

      // Bulk handlers pass an array (e.g. `IamCreatePermissionsRolesHandler`
      // forwards `IamCreatePermissionRoleInput[]`). Sanitize each item.
      // Casting the array as a single Record (the previous behavior) collapsed
      // the array into `{ '0': {...}, '1': {...} }`, which then broke the
      // downstream repository's `aggregates.map(...)`.
      if (Array.isArray(payload)) {
        args[payloadIndex] = payload.map((item) =>
          sanitizeRecord(item as Record<string, unknown>, schema, meta?.timezone),
        );
      } else {
        args[payloadIndex] = sanitizeRecord(
          payload as Record<string, unknown>,
          schema,
          meta?.timezone,
        );
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
