/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import {
  OAuthBrowserSession,
  OAuthCreateBrowserSessionInput,
  OAuthUpdateBrowserSessionByIdInput,
  OAuthUpdateBrowserSessionsInput,
} from '@api/graphql.js';
import { oAuthBrowserSessionTable } from '@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDrizzleBrowserSessionRepository extends DrizzleCatalystRepository<
  typeof oAuthBrowserSessionTable.$inferSelect,
  OAuthBrowserSession,
  OAuthCreateBrowserSessionInput,
  OAuthUpdateBrowserSessionByIdInput,
  OAuthUpdateBrowserSessionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = oAuthBrowserSessionTable;
    this.queryKey = 'oAuthBrowserSession';
    this.aggregateName = 'OAuthBrowserSession';
  }
}
