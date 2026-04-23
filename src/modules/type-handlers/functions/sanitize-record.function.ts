import { BadRequestException } from '@nestjs/common';
import { typeHandlers } from '../shared/type-handler.mapper';
import {
  FieldSchema,
  isFieldSchemaRelation,
  TypeHandlerOptions,
} from '../shared/type-handler.types';

/**
 * Pure function: validate + sanitize a record against a field schema.
 * Used by @Sanitize decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested payloads
 * using the thunked target schema. Errors accumulate across the whole tree
 * and are thrown as a single BadRequestException at the root call.
 */
export function sanitizeRecord(
  payload: Record<string, unknown>,
  schema: FieldSchema[],
  timezone?: string,
  pathPrefix: string = '',
  errorSink: string[] = [],
): Record<string, unknown> {
  const result = { ...payload };

  for (const field of schema) {
    if (!(field.name in result)) continue;

    const fieldPath = pathPrefix ? `${pathPrefix}.${field.name}` : field.name;

    if (isFieldSchemaRelation(field)) {
      const value = result[field.name];
      if (value === null || value === undefined) continue;

      const targetSchema = field.target();

      if (field.cardinality === 'one') {
        result[field.name] = sanitizeRecord(
          value as Record<string, unknown>,
          targetSchema,
          timezone,
          fieldPath,
          errorSink,
        );
      } else if (field.cardinality === 'many' && Array.isArray(value)) {
        result[field.name] = value.map((item, index) =>
          sanitizeRecord(
            item as Record<string, unknown>,
            targetSchema,
            timezone,
            `${fieldPath}[${index}]`,
            errorSink,
          ),
        );
      }

      continue;
    }

    const handler = typeHandlers[field.type];
    if (!handler) continue;

    const options: TypeHandlerOptions = {
      fieldName: fieldPath,
      maxLength: field.maxLength,
      nullable: field.nullable,
      timezone,
      enumOptions: field.enumOptions,
      decimals: field.decimals,
      rules: field.rules,
    };

    if (handler.validate) {
      try {
        handler.validate(result[field.name], options);
      } catch (error) {
        errorSink.push(error instanceof Error ? error.message : String(error));
      }
    }

    if (handler.sanitize) {
      result[field.name] = handler.sanitize(result[field.name], options);
    }
  }

  if (pathPrefix === '' && errorSink.length > 0) {
    throw new BadRequestException(errorSink);
  }

  return result;
}
