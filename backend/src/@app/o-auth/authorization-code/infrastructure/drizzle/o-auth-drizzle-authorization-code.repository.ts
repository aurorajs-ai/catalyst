/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import {
  OAuthAuthorizationCode,
  OAuthCreateAuthorizationCodeInput,
  OAuthUpdateAuthorizationCodeByIdInput,
  OAuthUpdateAuthorizationCodesInput,
} from '@api/graphql.js';
import { oAuthAuthorizationCodeTable } from '@app/o-auth/authorization-code/infrastructure/drizzle/o-auth-drizzle-authorization-code.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

@Injectable()
export class OAuthDrizzleAuthorizationCodeRepository extends DrizzleCatalystRepository<
  typeof oAuthAuthorizationCodeTable.$inferSelect,
  OAuthAuthorizationCode,
  OAuthCreateAuthorizationCodeInput,
  OAuthUpdateAuthorizationCodeByIdInput,
  OAuthUpdateAuthorizationCodesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = oAuthAuthorizationCodeTable;
    this.queryKey = 'oAuthAuthorizationCode';
    this.aggregateName = 'OAuthAuthorizationCode';
  }

  /**
   * Atomically marks an authorization code as used using a conditional UPDATE.
   *
   * Implements the single-use invariant from decision D4:
   *   UPDATE o_auth_authorization_code SET is_used = true WHERE id = ? AND is_used = false
   *
   * Returns `true` when exactly 1 row was updated (successful first-use), or `false` when
   * 0 rows were updated (code was already used or does not exist). The caller MUST treat
   * `false` as `invalid_grant` and abort token issuance.
   *
   * Manually maintained — Drizzle port of the Sequelize repository's customization.
   *
   * @rule BR-OAUTH-AUTHCODE-001
   */
  async consumeCode(id: string): Promise<boolean> {
    const updated = (await this.db
      .update(oAuthAuthorizationCodeTable)
      .set({ isUsed: true })
      .where(
        and(eq(oAuthAuthorizationCodeTable.id, id), eq(oAuthAuthorizationCodeTable.isUsed, false)),
      )
      .returning({ id: oAuthAuthorizationCodeTable.id })) as Array<{ id: string }>;
    return updated.length === 1;
  }
}
