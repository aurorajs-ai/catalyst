import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

export const JsonTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'object') {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: expected object or array, got ${typeof value}`,
      );
    }
  },
};

export const JsonbTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'object') {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: expected object or array, got ${typeof value}`,
      );
    }
  },
};
