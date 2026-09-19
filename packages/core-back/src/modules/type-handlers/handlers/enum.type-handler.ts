import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

export const EnumTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'string') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected string, got ${typeof value}`);
    }

    if (options?.enumOptions && !options.enumOptions.includes(value)) {
      throw new Error(
        `${options?.fieldName ?? 'Field'}: "${value}" is not a valid option. Valid: ${options.enumOptions.join(', ')}`,
      );
    }
  },
};
