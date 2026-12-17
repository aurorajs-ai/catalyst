/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
import {
  IamCreateTenantAccountInput,
  IamTenantAccount,
  IamUpdateTenantAccountByIdInput,
  IamUpdateTenantsAccountsInput,
} from '@api/graphql.js';
import { iamTenantAccountTable } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class IamDrizzleTenantAccountRepository extends DrizzleCatalystRepository<
  typeof iamTenantAccountTable.$inferSelect,
  IamTenantAccount,
  IamCreateTenantAccountInput,
  IamUpdateTenantAccountByIdInput,
  IamUpdateTenantsAccountsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamTenantAccountTable;
    this.queryKey = 'iamTenantAccount';
    this.aggregateName = 'IamTenantAccount';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
