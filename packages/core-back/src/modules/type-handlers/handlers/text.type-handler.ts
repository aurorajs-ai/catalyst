import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

export const TextTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
    }
  },

  sanitize(value: unknown): unknown {
    if (typeof value === 'string') return value.trim();
    return value;
  },
};
