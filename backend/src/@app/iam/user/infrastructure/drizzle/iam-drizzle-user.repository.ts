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
import { eq, sql } from 'drizzle-orm';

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

  /**
   * Counts one failed login in ONE statement, so concurrent failures are all counted (no lost
   * update). At `maxAttempts` the counter resets to 0 and `locked_until` becomes
   * `now() + lockSeconds`; both assignments read the pre-update row, as Postgres evaluates every
   * SET expression against the old values.
   *
   * Manually maintained.
   */
  async recordFailedLogin(userId: string, maxAttempts: number, lockSeconds: number): Promise<void> {
    const attempts = iamUserTable.failedLoginAttempts;

    await this.db
      .update(iamUserTable)
      .set({
        failedLoginAttempts: sql`CASE WHEN ${attempts} + 1 >= ${maxAttempts} THEN 0 ELSE ${attempts} + 1 END`,
        lockedUntil: sql`CASE WHEN ${attempts} + 1 >= ${maxAttempts} THEN now() + make_interval(secs => ${lockSeconds}) ELSE ${iamUserTable.lockedUntil} END`,
      })
      .where(eq(iamUserTable.id, userId));
  }

  /**
   * Clears the failed-login counter and the lock after a successful login.
   *
   * Manually maintained.
   */
  async resetFailedLogins(userId: string): Promise<void> {
    await this.db
      .update(iamUserTable)
      .set({ failedLoginAttempts: 0, lockedUntil: null })
      .where(eq(iamUserTable.id, userId));
  }
}
