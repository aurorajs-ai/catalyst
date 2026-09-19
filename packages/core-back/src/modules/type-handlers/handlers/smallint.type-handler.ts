import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

export const SmallintTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected integer, got ${typeof value}`);
    }
  },
};
