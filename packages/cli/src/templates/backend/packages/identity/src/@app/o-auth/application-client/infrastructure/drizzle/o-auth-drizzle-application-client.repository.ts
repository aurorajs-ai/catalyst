/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
import {
  OAuthApplicationClient,
  OAuthCreateApplicationClientInput,
  OAuthUpdateApplicationClientByIdInput,
  OAuthUpdateApplicationsClientsInput,
} from '@api/graphql.js';
import { oAuthApplicationClientTable } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class OAuthDrizzleApplicationClientRepository extends DrizzleCatalystRepository<
  typeof oAuthApplicationClientTable.$inferSelect,
  OAuthApplicationClient,
  OAuthCreateApplicationClientInput,
  OAuthUpdateApplicationClientByIdInput,
  OAuthUpdateApplicationsClientsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = oAuthApplicationClientTable;
    this.queryKey = 'oAuthApplicationClient';
    this.aggregateName = 'OAuthApplicationClient';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
