/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
// Manually maintained — credential exposes NO create/update inputs at the API surface
// (rows are written internally by the token flows), so `@api/graphql` has no
// OAuthCreate/UpdateCredential*Input types. Mirror the Sequelize repo: type only the
// Aggregate generic and let the input generics fall back to their defaults.
import { OAuthCredential } from '@api/graphql';
import { oAuthCredentialTable } from '@app/o-auth/credential';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDrizzleCredentialRepository extends DrizzleCatalystRepository<
  typeof oAuthCredentialTable.$inferSelect,
  OAuthCredential
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = oAuthCredentialTable;
    this.queryKey = 'oAuthCredential';
    this.aggregateName = 'OAuthCredential';
  }
}
