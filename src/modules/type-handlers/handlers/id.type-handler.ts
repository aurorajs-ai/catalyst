import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const IdTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string' || !UUID_V4_REGEX.test(value)) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: value "${String(value)}" is not a valid UUID v4`,
      );
    }
  },

  sanitize(value: unknown): unknown {
    if (typeof value === 'string') return value.toLowerCase().trim();
    return value;
  },
};
