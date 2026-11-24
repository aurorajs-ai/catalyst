/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import {
  OAuthAccessToken,
  OAuthCreateAccessTokenInput,
  OAuthUpdateAccessTokenByIdInput,
  OAuthUpdateAccessTokensInput,
} from '@api/graphql.js';
import { oAuthAccessTokenTable } from '@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { inArray } from 'drizzle-orm';

@Injectable()
export class OAuthDrizzleAccessTokenRepository extends DrizzleCatalystRepository<
  typeof oAuthAccessTokenTable.$inferSelect,
  OAuthAccessToken,
  OAuthCreateAccessTokenInput,
  OAuthUpdateAccessTokenByIdInput,
  OAuthUpdateAccessTokensInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = oAuthAccessTokenTable;
    this.queryKey = 'oAuthAccessToken';
    this.aggregateName = 'OAuthAccessToken';
  }

  /**
   * Revokes the given access tokens in one statement. Idempotent: already-revoked rows stay
   * revoked. The guard reads this flag on every request, so the effect is immediate.
   *
   * Manually maintained.
   */
  async revokeByIds(ids: string[]): Promise<void> {
    if (ids.length === 0) return;

    await this.db
      .update(oAuthAccessTokenTable)
      .set({ isRevoked: true })
      .where(inArray(oAuthAccessTokenTable.id, ids));
  }
}
