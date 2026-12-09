/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/credential.module.yaml
 */
// Manually maintained — credential exposes NO update input at the API surface (rows are
// write-once audit log; there is no update flow), so the UpdateByIdInput/UpdateInput generics
// fall back to their Aggregate default. CreateInput IS typed (OAuthCreateCredentialInput,
// mask-oauth-token-columns) since the credential write payload is now typed too — see
// OAuthCreateCredentialService.
import { type OAuthCreateCredentialInput, OAuthCredential } from '@api/graphql.js';
import { oAuthCredentialTable } from '@app/o-auth/credential/infrastructure/drizzle/o-auth-drizzle-credential.schema.js';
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
  OAuthCredential,
  OAuthCreateCredentialInput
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
