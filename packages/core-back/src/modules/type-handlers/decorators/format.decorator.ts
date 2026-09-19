import { HandlerMeta } from '../../../domain/index.js';
import { formatRecord } from '../functions/format-record.functions.js';
import { FieldSchema } from '../shared/type-handler.types.js';

/**
 * Method decorator that formats the return value through the
 * type handler pipeline after the method executes.
 *
 * Automatically detects the return shape:
 *   - Single object  → formats the object
 *   - Array          → formats each element
 *   - Pagination     → formats each element in .rows
 *
 * Reads timezone from the last argument (HandlerMeta).
 *
 * @example
 * @Format(IamTagFieldSchema)
 * async main(query?, constraint?, meta?: HandlerMeta): Promise<IamTag[]> { }
 */
export function Format(schema: FieldSchema[]): MethodDecorator {
  return function (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      const meta = args[args.length - 1] as HandlerMeta | undefined;
      const result = await originalMethod.apply(this, args);

      if (result === null || result === undefined) return result;

      // Pagination: { total, count, rows }
      if (isPagination(result)) {
        return {
          ...result,
          rows: result.rows.map((row) =>
            formatRecord(row as Record<string, unknown>, schema, meta?.timezone),
          ),
        };
      }

      // Array
      if (Array.isArray(result)) {
        return result.map((item) =>
          formatRecord(item as Record<string, unknown>, schema, meta?.timezone),
        );
      }

      // Primitive return values (e.g. boolean from bulk-create handlers
      // that return `true` to signal success) are not record-shaped — return
      // them as-is. Without this, `formatRecord` would attempt
      // `field.name in result` against a primitive and throw TypeError.
      if (typeof result !== 'object') return result;

      // Single object
      return formatRecord(result as Record<string, unknown>, schema, meta?.timezone);
    };

    return descriptor;
  };
}

function isPagination(value: unknown): value is { total: number; count: number; rows: unknown[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'rows' in value &&
    'total' in value &&
    Array.isArray((value as { rows: unknown[] }).rows)
  );
}
