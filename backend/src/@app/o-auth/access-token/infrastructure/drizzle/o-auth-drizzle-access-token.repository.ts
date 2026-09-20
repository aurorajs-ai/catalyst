/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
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
}
