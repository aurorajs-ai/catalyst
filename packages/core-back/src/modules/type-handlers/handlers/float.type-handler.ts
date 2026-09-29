import { TypeHandler, TypeHandlerOptions } from '../shared/type-handler.types.js';

/**
 * Mirrors `DecimalTypeHandler.validate` minus the `options.decimals`
 * precision/scale check — `float` (aurora-2.0.json `type` enum) has no
 * `decimals` option, it's an unconstrained floating-point number. No
 * `sanitize`/`format`, same as `int`/`bigint`: node-pg already parses
 * float4/float8 into a JS number. `decimal` does define `format`, because
 * node-pg returns `numeric` as text.
 */
export const FloatTypeHandler: TypeHandler = {
  validate(value: unknown, options?: TypeHandlerOptions): void {
    if (options?.nullable && (value === null || value === undefined)) return;

    if (typeof value !== 'number' || isNaN(value)) {
      throw new Error(`${options?.fieldName ?? 'Field'}: expected number, got ${typeof value}`);
    }
  },
};
