/**
 * Non-exported brand (design D4): the only way to produce a value of type
 * `MaskedPropertyQueryExemption` is the `unsafeAllowMaskedPropertyQuery` factory below — a plain
 * object literal cannot satisfy the type because it cannot name this module-private symbol. One
 * grep for `unsafeAllowMaskedPropertyQuery(` over `backend/src` therefore yields the COMPLETE list
 * of trusted call sites (verified by the D5 static contract test).
 *
 * The brand is also checked at RUNTIME by `exemptionCovers`, because a compiler-only brand is
 * defeated by a single `as MaskedPropertyQueryExemption` cast — which type-checks and would have
 * worked.
 */
declare const EXEMPTION_BRAND: unique symbol;
/**
 * An explicit, per-call, reason-carrying opt-out of the masked-property query guard. Trust is
 * never implicit-by-layer (being server-side code is not itself sufficient) — a caller that
 * legitimately needs to filter, sort, or aggregate by a `secret`/`password` property must name
 * the EXACT aggregate, the EXACT properties, and write down WHY.
 */
export interface MaskedPropertyQueryExemption {
    readonly [EXEMPTION_BRAND]: true;
    /**
     * The ONE aggregate this exemption applies to (`this.aggregateName` on the repository). Scoping
     * by aggregate is what stops an exemption for `OAuthRefreshToken.token` from also unlocking
     * `OAuthAccessToken.token` if the value is ever reused on another repository.
     */
    readonly aggregate: string;
    /** The exact property names this exemption covers — never a boolean, never a wildcard. */
    readonly properties: readonly string[];
    /** Why this call site is trusted — mandatory, so the review question is answered in the diff. */
    readonly reason: string;
}
export interface UnsafeAllowMaskedPropertyQueryOptions {
    aggregate: string;
    properties: string[];
    reason: string;
}
/**
 * The ONLY way to construct a {@link MaskedPropertyQueryExemption}. Throws on a blanket/empty
 * opt-out attempt (an empty `properties` array), a missing/blank `aggregate`, or a missing/blank
 * `reason` — each would defeat the "named, scoped and self-documenting at the call site" guarantee
 * design D4 requires.
 */
export declare function unsafeAllowMaskedPropertyQuery(options: UnsafeAllowMaskedPropertyQueryOptions): MaskedPropertyQueryExemption;
/**
 * Whether `exemption` (if any) is a genuine factory-built exemption, scoped to `aggregateName`,
 * that names `propertyName`. All three conditions are checked at runtime: the brand (a cast
 * defeats the compile-time one), the aggregate, and the property.
 */
export declare function exemptionCovers(exemption: MaskedPropertyQueryExemption | undefined, aggregateName: string, propertyName: string): boolean;
export {};
//# sourceMappingURL=masked-property-exemption.d.ts.map