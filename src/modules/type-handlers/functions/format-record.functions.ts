import { typeHandlers } from '../shared/type-handler.mapper';
import { FieldSchema, TypeHandlerOptions } from '../shared/type-handler.types';

/**
 * Pure function: format a record for output (apply timezone, mask data, etc.).
 * Used by @Format decorator.
 */
export function formatRecord(
  record: Record<string, unknown>,
  schema: FieldSchema[],
  timezone?: string,
): Record<string, unknown> {
  const result = { ...record };

  for (const field of schema) {
    if (!(field.name in result)) continue;

    const handler = typeHandlers[field.type];
    if (!handler?.format) continue;

    const options: TypeHandlerOptions = {
      fieldName: field.name,
      timezone,
      nullable: field.nullable,
      rules: field.rules,
    };

    result[field.name] = handler.format(result[field.name], options);
  }

  return result;
}
