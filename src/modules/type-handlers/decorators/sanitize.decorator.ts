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
 * Reads timezone from the last argument (HandlerMeta).
 *
 * @example
 * @Sanitize(IamTagFieldSchema)
 * async main(payload, meta?) { }
 *
 * @Sanitize({ schema: IamTagFieldSchema, payloadIndex: 1 })
 * async main(otherArg, payload, meta?) { }
 */
export function Sanitize(
  schemaOrOptions: FieldSchema[] | SanitizeOptions,
): MethodDecorator {
  const { schema, payloadIndex } = Array.isArray(schemaOrOptions)
    ? { schema: schemaOrOptions, payloadIndex: 0 }
    : {
        schema: schemaOrOptions.schema,
        payloadIndex: schemaOrOptions.payloadIndex ?? 0,
      };

  return function (
    _target: object,
    _propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: unknown[]) {
      const payload = args[payloadIndex] as Record<string, unknown>;
      const meta = args[args.length - 1] as HandlerMeta | undefined;

      args[payloadIndex] = sanitizeRecord(payload, schema, meta?.timezone);

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
