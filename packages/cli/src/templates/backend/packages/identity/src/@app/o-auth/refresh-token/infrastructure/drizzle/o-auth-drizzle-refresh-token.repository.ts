/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import {
  OAuthCreateRefreshTokenInput,
  OAuthRefreshToken,
  OAuthUpdateRefreshTokenByIdInput,
  OAuthUpdateRefreshTokensInput,
} from '@api/graphql.js';
import { oAuthRefreshTokenTable } from '@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

@Injectable()
export class OAuthDrizzleRefreshTokenRepository extends DrizzleCatalystRepository<
  typeof oAuthRefreshTokenTable.$inferSelect,
  OAuthRefreshToken,
  OAuthCreateRefreshTokenInput,
  OAuthUpdateRefreshTokenByIdInput,
  OAuthUpdateRefreshTokensInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = oAuthRefreshTokenTable;
    this.queryKey = 'oAuthRefreshToken';
    this.aggregateName = 'OAuthRefreshToken';
  }

  /**
   * Revokes a refresh token only while it is still active, in one statement:
   *   UPDATE o_auth_refresh_token SET is_revoked = true WHERE id = ? AND is_revoked = false
   *
   * Returns `true` for the single caller that flipped the flag, `false` when the row was already
   * revoked (a concurrent rotation won). Rotation depends on this being atomic: a read followed by
   * an update lets two requests both mint a new pair from the same token.
   *
   * Manually maintained.
   */
  async revokeIfActive(id: string): Promise<boolean> {
    const updated = (await this.db
      .update(oAuthRefreshTokenTable)
      .set({ isRevoked: true })
      .where(and(eq(oAuthRefreshTokenTable.id, id), eq(oAuthRefreshTokenTable.isRevoked, false)))
      .returning({ id: oAuthRefreshTokenTable.id })) as Array<{ id: string }>;
    return updated.length === 1;
  }

  /**
   * Revokes every refresh token that carries an authorization code id (reuse of the code, or of an
   * already-revoked refresh token, means the chain born from that exchange is compromised) and
   * returns the ids of their paired access tokens, so the caller can revoke those too. Rows that
   * were already revoked are included: their access tokens are revoked again, which is idempotent.
   *
   * Manually maintained.
   */
  async revokeByAuthorizationCode(authorizationCodeId: string): Promise<string[]> {
    const updated = (await this.db
      .update(oAuthRefreshTokenTable)
      .set({ isRevoked: true })
      .where(eq(oAuthRefreshTokenTable.authorizationCodeId, authorizationCodeId))
      .returning({ accessTokenId: oAuthRefreshTokenTable.accessTokenId })) as Array<{
      accessTokenId: string;
    }>;
    return updated.map((row) => row.accessTokenId);
  }
}
