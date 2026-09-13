/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import {
  IamCreateRoleAccountInput,
  IamRoleAccount,
  IamUpdateRoleAccountByIdInput,
  IamUpdateRolesAccountsInput,
} from '@api/graphql';
import { iamRoleAccountTable } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.schema';
import {
  AuditingRunner,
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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamRoleAccountTable;
    this.queryKey = 'iamRoleAccount';
    this.aggregateName = 'IamRoleAccount';
  }
}
