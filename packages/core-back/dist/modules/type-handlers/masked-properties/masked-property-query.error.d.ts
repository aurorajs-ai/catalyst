import { ForbiddenException } from '@nestjs/common';
export interface MaskedPropertyQueryErrorParams {
    /** The masked property name the caller referenced. */
    property: string;
    /** The aggregate name the query targeted (`this.aggregateName` on the repository). */
    aggregate: string;
}
/**
 * A translated 403 — never the generic 500 `QueryDslError` would surface as (design D6). Follows
 * the body shape `drizzle-base.repository.ts` already emits for `Errors.UniqueConstraint`
 * (`mapUniqueConstraintError`), and the same warning that shape carries: NEVER copy a driver
 * message or any fragment of the stored value into `message` — the client-facing detail travels
 * only in `translation` + `params`.
 */
export declare class MaskedPropertyQueryError extends ForbiddenException {
    constructor({ property, aggregate }: MaskedPropertyQueryErrorParams);
}
//# sourceMappingURL=masked-property-query.error.d.ts.map