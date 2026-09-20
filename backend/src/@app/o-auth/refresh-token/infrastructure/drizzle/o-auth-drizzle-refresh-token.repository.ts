/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import {
  OAuthCreateRefreshTokenInput,
  OAuthRefreshToken,
  OAuthUpdateRefreshTokenByIdInput,
  OAuthUpdateRefreshTokensInput,
} from '@api/graphql.js';
import { oAuthRefreshTokenTable } from '@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = oAuthRefreshTokenTable;
    this.queryKey = 'oAuthRefreshToken';
    this.aggregateName = 'OAuthRefreshToken';
  }
}
