import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

export const BooleanTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'boolean') {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected boolean, got ${typeof value}`);
    }
  },
};
