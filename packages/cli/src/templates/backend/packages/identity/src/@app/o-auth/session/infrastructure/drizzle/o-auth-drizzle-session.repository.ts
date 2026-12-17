/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import {
  OAuthCreateSessionInput,
  OAuthSession,
  OAuthUpdateSessionByIdInput,
  OAuthUpdateSessionsInput,
} from '@api/graphql.js';
import { oAuthSessionTable } from '@app/o-auth/session/infrastructure/drizzle/o-auth-drizzle-session.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDrizzleSessionRepository extends DrizzleCatalystRepository<
  typeof oAuthSessionTable.$inferSelect,
  OAuthSession,
  OAuthCreateSessionInput,
  OAuthUpdateSessionByIdInput,
  OAuthUpdateSessionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = oAuthSessionTable;
    this.queryKey = 'oAuthSession';
    this.aggregateName = 'OAuthSession';
  }
}
