import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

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

    if (options?.rules?.minLength && value.length < (options.rules.minLength as number)) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: min length is ${options.rules.minLength}, got ${value.length}`,
      );
    }
  },

  sanitize(value: unknown): unknown {
    if (typeof value === 'string') return value.trim();
    return value;
  },
};
