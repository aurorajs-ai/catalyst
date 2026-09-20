import { HandlerMeta } from '../../../domain/index.js';
import { SanitizeOperation, sanitizeRecord } from '../functions/sanitize-record.function.js';
import { FieldSchema } from '../shared/type-handler.types.js';

export interface SanitizeOptions {
  schema: FieldSchema[];
  payloadIndex?: number;
  /**
   * Which write operation the decorated handler performs
   * (add-create-only-property-semantics; mandatory since
   * mandatory-schema-decorator-operation). REQUIRED: the array form that
   * used to leave this undefined — and silently resolve to `'create'` — is
   * gone, because that silence is exactly what let a `createOnly` field
   * reach an update handler unrejected. Only the object form ever accepted
   * it, and the object form is now the only form.
   */
  operation: SanitizeOperation;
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
 * @Sanitize({ schema: IamTagFieldSchema, operation: 'create' })
 * async main(payload, meta?) { }
 *
 * @Sanitize({ schema: IamTagFieldSchema, payloadIndex: 1, operation: 'update' })
 * async main(otherArg, payload, meta?) { }
 */
export function Sanitize(options: SanitizeOptions): MethodDecorator {
  const { schema, payloadIndex = 0, operation } = options;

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
          sanitizeRecord(
            item as Record<string, unknown>,
            schema,
            meta?.timezone,
            undefined,
            undefined,
            operation,
          ),
        );
      } else {
        args[payloadIndex] = sanitizeRecord(
          payload as Record<string, unknown>,
          schema,
          meta?.timezone,
          undefined,
          undefined,
          operation,
        );
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
