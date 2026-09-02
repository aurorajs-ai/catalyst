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
const EXEMPTION_BRAND: unique symbol = Symbol('MaskedPropertyQueryExemption');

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
export function unsafeAllowMaskedPropertyQuery(
  options: UnsafeAllowMaskedPropertyQueryOptions,
): MaskedPropertyQueryExemption {
  if (options.properties.length === 0) {
    throw new Error(
      'unsafeAllowMaskedPropertyQuery requires at least one named property — a blanket exemption is not allowed.',
    );
  }
  if (options.aggregate.trim().length === 0) {
    throw new Error(
      'unsafeAllowMaskedPropertyQuery requires the aggregate name the exemption is scoped to.',
    );
  }
  if (options.reason.trim().length === 0) {
    throw new Error(
      'unsafeAllowMaskedPropertyQuery requires a non-empty reason explaining why this call site is trusted.',
    );
  }

  return {
    [EXEMPTION_BRAND]: true,
    aggregate: options.aggregate,
    properties: [...options.properties],
    reason: options.reason,
  };
}

/**
 * Whether `exemption` (if any) is a genuine factory-built exemption, scoped to `aggregateName`,
 * that names `propertyName`. All three conditions are checked at runtime: the brand (a cast
 * defeats the compile-time one), the aggregate, and the property.
 */
export function exemptionCovers(
  exemption: MaskedPropertyQueryExemption | undefined,
  aggregateName: string,
  propertyName: string,
): boolean {
  if (!exemption || exemption[EXEMPTION_BRAND] !== true) return false;
  if (exemption.aggregate !== aggregateName) return false;

  return exemption.properties.includes(propertyName);
}
