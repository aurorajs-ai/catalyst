/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import {
  OAuthCreateScopeInput,
  OAuthScope,
  OAuthUpdateScopeByIdInput,
  OAuthUpdateScopesInput,
} from '@api/graphql.js';
import { oAuthScopeTable } from '@app/o-auth/scope/infrastructure/drizzle/o-auth-drizzle-scope.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDrizzleScopeRepository extends DrizzleCatalystRepository<
  typeof oAuthScopeTable.$inferSelect,
  OAuthScope,
  OAuthCreateScopeInput,
  OAuthUpdateScopeByIdInput,
  OAuthUpdateScopesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = oAuthScopeTable;
    this.queryKey = 'oAuthScope';
    this.aggregateName = 'OAuthScope';
  }
}
