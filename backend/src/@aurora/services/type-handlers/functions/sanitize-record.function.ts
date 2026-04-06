import { BadRequestException } from '@nestjs/common';
import { typeHandlers } from '../shared/type-handler.mapper';
import { FieldSchema, TypeHandlerOptions } from '../shared/type-handler.types';

/**
 * Pure function: validate + sanitize a record against a field schema.
 * Used by @Sanitize decorator.
 */
export function sanitizeRecord(
  payload: Record<string, unknown>,
  schema: FieldSchema[],
  timezone?: string,
): Record<string, unknown> {
  const result = { ...payload };
  const errors: string[] = [];

  for (const field of schema) {
    if (!(field.name in result)) continue;

    const handler = typeHandlers[field.type];
    if (!handler) continue;

    const options: TypeHandlerOptions = {
      fieldName: field.name,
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
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }

    if (handler.sanitize) {
      result[field.name] = handler.sanitize(result[field.name], options);
    }
  }

  if (errors.length > 0) {
    throw new BadRequestException(errors);
  }

  return result;
}
