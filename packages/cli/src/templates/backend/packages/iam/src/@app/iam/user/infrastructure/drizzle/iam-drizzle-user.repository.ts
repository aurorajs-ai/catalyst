/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import {
  IamCreateUserInput,
  IamUpdateUserByIdInput,
  IamUpdateUsersInput,
  IamUser,
} from '@api/graphql.js';
import { iamUserTable } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class IamDrizzleUserRepository extends DrizzleCatalystRepository<
  typeof iamUserTable.$inferSelect,
  IamUser,
  IamCreateUserInput,
  IamUpdateUserByIdInput,
  IamUpdateUsersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamUserTable;
    this.queryKey = 'iamUser';
    this.aggregateName = 'IamUser';
  }
}
