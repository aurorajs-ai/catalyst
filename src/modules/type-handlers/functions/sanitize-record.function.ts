import { BadRequestException } from '@nestjs/common';
import { typeHandlers } from '../shared/type-handler.mapper';
import {
  FieldSchema,
  isFieldSchemaRelation,
  isStructuredHandlerError,
  StructuredHandlerError,
  TypeHandlerOptions,
} from '../shared/type-handler.types';

/**
 * Pure function: validate + sanitize a record against a field schema.
 * Used by @Sanitize decorator.
 *
 * Recursion: entries with `type: 'relation'` recurse into nested payloads
 * using the thunked target schema. Errors accumulate across the whole tree
 * and are thrown as a single BadRequestException at the root call.
 *
 * `errorSink` mixes plain strings (15/16 handlers — unchanged) with
 * `StructuredHandlerError` objects (enforce-required-many-to-many-relationships,
 * design.md D3 — currently only `ArrayTypeHandler`'s `rules.minLength` violation).
 * Additive/backward-compatible: existing consumers that only ever saw strings
 * still see strings from every handler except the new one.
 */
export function sanitizeRecord(
  payload: Record<string, unknown>,
  schema: FieldSchema[],
  timezone?: string,
  pathPrefix: string = '',
  errorSink: (string | StructuredHandlerError)[] = [],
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
        if (isStructuredHandlerError(error)) {
          errorSink.push(error);
        } else if (error instanceof Error) {
          errorSink.push(error.message);
        } else {
          errorSink.push(String(error));
        }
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
