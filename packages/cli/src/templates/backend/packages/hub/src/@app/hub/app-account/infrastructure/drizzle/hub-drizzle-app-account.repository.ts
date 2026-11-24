/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import {
  HubAppAccount,
  HubCreateAppAccountInput,
  HubUpdateAppAccountByIdInput,
  HubUpdateAppsAccountsInput,
} from '@api/graphql.js';
import { hubAppAccountTable } from '@app/hub/app-account/infrastructure/drizzle/hub-drizzle-app-account.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class HubDrizzleAppAccountRepository extends DrizzleCatalystRepository<
  typeof hubAppAccountTable.$inferSelect,
  HubAppAccount,
  HubCreateAppAccountInput,
  HubUpdateAppAccountByIdInput,
  HubUpdateAppsAccountsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = hubAppAccountTable;
    this.queryKey = 'hubAppAccount';
    this.aggregateName = 'HubAppAccount';
  }
}
