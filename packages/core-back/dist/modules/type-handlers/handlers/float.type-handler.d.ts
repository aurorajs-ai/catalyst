import { TypeHandler } from '../shared/type-handler.types';
/**
 * Mirrors `DecimalTypeHandler.validate` minus the `options.decimals`
 * precision/scale check — `float` (aurora-2.0.json `type` enum) has no
 * `decimals` option, it's an unconstrained floating-point number. No
 * `sanitize`/`format`, same as `decimal`/`int`/`bigint`.
 */
export declare const FloatTypeHandler: TypeHandler;
//# sourceMappingURL=float.type-handler.d.ts.map