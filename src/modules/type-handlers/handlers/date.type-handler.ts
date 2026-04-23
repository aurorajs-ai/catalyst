import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const DateTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string' || !DATE_REGEX.test(value) || isNaN(Date.parse(value))) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: "${String(value)}" is not a valid date (expected YYYY-MM-DD)`,
      );
    }
  },

  sanitize(value: unknown): unknown {
    if (typeof value === 'string' && !isNaN(Date.parse(value))) {
      // normalize to YYYY-MM-DD
      return new Date(value).toISOString().split('T')[0];
    }
    return value;
  },
};
