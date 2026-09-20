import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

export const VarcharTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
    }

    if (options?.maxLength && value.length > options.maxLength) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: max length is ${options.maxLength}, got ${value.length}`,
      );
    }

    const minLength = options?.rules?.minLength as number | undefined;
    if (minLength !== undefined && value.length < minLength) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: min length is ${minLength}, got ${value.length}`,
      );
    }
  },

  sanitize(value: unknown): unknown {
    if (typeof value === 'string') return value.trim();
    return value;
  },
};
