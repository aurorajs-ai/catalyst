import { formatRecord } from '../functions/format-record.functions';
import { HandlerMeta } from '../handler-meta.interface';
import { FieldSchema } from '../shared/type-handler.types';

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
          rows: result.rows.map((row: Record<string, unknown>) =>
            formatRecord(row, schema, meta?.timezone),
          ),
        };
      }

      // Array
      if (Array.isArray(result)) {
        return result.map((item: Record<string, unknown>) =>
          formatRecord(item, schema, meta?.timezone),
        );
      }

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
