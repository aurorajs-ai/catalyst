/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
import {
  IamCreateRoleAccountInput,
  IamRoleAccount,
  IamUpdateRoleAccountByIdInput,
  IamUpdateRolesAccountsInput,
} from '@api/graphql.js';
import { iamRoleAccountTable } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class IamDrizzleRoleAccountRepository extends DrizzleCatalystRepository<
  typeof iamRoleAccountTable.$inferSelect,
  IamRoleAccount,
  IamCreateRoleAccountInput,
  IamUpdateRoleAccountByIdInput,
  IamUpdateRolesAccountsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamRoleAccountTable;
    this.queryKey = 'iamRoleAccount';
    this.aggregateName = 'IamRoleAccount';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
