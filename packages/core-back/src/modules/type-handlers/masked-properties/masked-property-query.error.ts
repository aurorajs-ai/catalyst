import { ForbiddenException } from '@nestjs/common';

export interface MaskedPropertyQueryErrorParams {
  /** The masked property name the caller referenced. */
  property: string;
  /**
   * The aggregate that OWNS the masked property — `this.aggregateName` on the repository the
   * query targeted directly, or, when the reference was reached by relation, the aggregate the
   * relation's target schema is registered under. Never the query's ROOT aggregate when the two
   * differ: a rejection on `credential.accessToken.token` names `OAuthAccessToken`, not
   * `OAuthCredential`, because `token` lives on the former.
   */
  aggregate: string;
}

/**
 * A translated 403 — never the generic 500 `QueryDslError` would surface as (design D6). Follows
 * the body shape `drizzle-base.repository.ts` already emits for `Errors.UniqueConstraint`
 * (`mapUniqueConstraintError`), and the same warning that shape carries: NEVER copy a driver
 * message or any fragment of the stored value into `message` — the client-facing detail travels
 * only in `translation` + `params`.
 */
export class MaskedPropertyQueryError extends ForbiddenException {
  constructor({ property, aggregate }: MaskedPropertyQueryErrorParams) {
    super({
      statusCode: 403,
      error: 'Forbidden',
      message: `Query on masked property "${property}" of ${aggregate} is not allowed.`,
      translation: 'Errors.MaskedPropertyNotQueryable',
      params: { property, aggregate },
    });
  }
}
