import { BadRequestException } from '@nestjs/common';
import { FieldSchema, TypeHandlerOptions } from './type-handler.interface';
import { typeHandlers } from './type-handlers';

/**
 * Pure function: validate + sanitize a record against a field schema.
 * Used by both the @Sanitize decorator and the DataPipeline service.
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
        errors.push(error.message);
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

/**
 * Pure function: format a record for output (apply timezone, mask data, etc.).
 * Used by both the @Format decorator and the DataPipeline service.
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
