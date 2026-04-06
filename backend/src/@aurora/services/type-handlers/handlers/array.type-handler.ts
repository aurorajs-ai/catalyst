import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types';

export const ArrayTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (!Array.isArray(value)) {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected array, got ${typeof value}`);
    }
  },
};
