import { FieldSchema } from '../shared/type-handler.types';
/**
 * The two `FieldSchema` types whose value the `secret` and `password` type handlers strip on
 * READ (`format` returns `undefined`) — see `secret.type-handler.ts` / `password.type-handler.ts`.
 * A property declared with either type is what `masked-property-query.guard.ts` refuses to let a
 * caller reference from a query statement.
 *
 * SINGLE SOURCE OF TRUTH: every consumer — the guard's enforcement point, the app-side
 * registration spec, and the `scripts/contracts/` completeness test — derives its notion of
 * "masked" from this const (via {@link isMaskedPropertyType} where a predicate is needed). A
 * duplicated copy of the list is how a third masked type ends up declared everywhere and enforced
 * nowhere.
 */
export declare const MASKED_PROPERTY_TYPES: readonly ["secret", "password"];
export type MaskedPropertyType = (typeof MASKED_PROPERTY_TYPES)[number];
/** Whether a `FieldSchemaScalar.type` string is one of the masked types. */
export declare function isMaskedPropertyType(type: string): type is MaskedPropertyType;
/**
 * Registers the full set of aggregate schemas the guard may resolve. REPLACES the whole registry
 * rather than merging into it (design D2 — "re-registration replaces rather than merges"): a
 * single composition-root call at boot is the only expected caller, so a stale entry from a
 * previous call could otherwise survive a redeploy that removed it.
 */
export declare function registerMaskedPropertySchemas(schemas: Record<string, FieldSchema[]>): void;
/**
 * Every aggregate name currently registered. Not part of the published package surface (it is not
 * re-exported from `type-handlers/index.ts`): its only consumers are this package's own specs,
 * which assert that `DrizzleConfigModule.forRoot()` populated the registry.
 */
export declare function getRegisteredAggregateNames(): string[];
/** The exact registered `FieldSchema[]` for `aggregateName`, or `undefined` if unregistered. */
export declare function getRegisteredSchema(aggregateName: string): FieldSchema[] | undefined;
//# sourceMappingURL=masked-property-registry.d.ts.map