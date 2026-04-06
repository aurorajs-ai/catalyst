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
  // Serialize to strip ORM internals (e.g. Sequelize instances expose
  // dataValues, _previousDataValues, etc. on spread). JSON.stringify
  // triggers .toJSON(), producing a plain object with only data fields.
  const result = JSON.parse(JSON.stringify(record));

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
