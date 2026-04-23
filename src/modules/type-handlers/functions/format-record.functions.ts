import { typeHandlers } from '../shared/type-handler.mapper';
import {
  FieldSchema,
  isFieldSchemaRelation,
  TypeHandlerOptions,
} from '../shared/type-handler.types';

/**
 * Pure function: format a record for output (apply timezone, mask data, etc.).
 * Used by @Format decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested sub-trees
 * using the thunked target schema. The input record is serialized once at
 * the root call to strip ORM internals; recursion operates in-place on the
 * already-plain sub-trees (no re-cloning).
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
  return formatRecordInPlace(result, schema, timezone);
}

function formatRecordInPlace(
  result: Record<string, unknown>,
  schema: FieldSchema[],
  timezone?: string,
): Record<string, unknown> {
  for (const field of schema) {
    if (!(field.name in result)) continue;

    if (isFieldSchemaRelation(field)) {
      const value = result[field.name];
      if (value === null || value === undefined) continue;

      const targetSchema = field.target();

      if (field.cardinality === 'one') {
        result[field.name] = formatRecordInPlace(
          value as Record<string, unknown>,
          targetSchema,
          timezone,
        );
      } else if (field.cardinality === 'many' && Array.isArray(value)) {
        result[field.name] = value.map((item) =>
          formatRecordInPlace(item as Record<string, unknown>, targetSchema, timezone),
        );
      }

      continue;
    }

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
