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
import { and, eq, isNull, or, sql } from 'drizzle-orm';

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
   * Reserves one login attempt in ONE conditional statement, BEFORE the password is compared:
   * concurrent guesses cannot all read an unlocked account and then count their failures later.
   * Only a row that is not locked (per the database clock) matches; no row back means locked.
   * The increment counts the attempt whatever its outcome (success resets it). At `maxAttempts`
   * the counter resets to 0 and `locked_until` becomes `now() + lockSeconds`; both assignments
   * read the pre-update row, as Postgres evaluates every SET expression against the old values.
   *
   * Manually maintained.
   */
  async reserveLoginAttempt(
    userId: string,
    maxAttempts: number,
    lockSeconds: number,
  ): Promise<boolean> {
    const attempts = iamUserTable.failedLoginAttempts;

    const rows = await this.db
      .update(iamUserTable)
      .set({
        failedLoginAttempts: sql`CASE WHEN ${attempts} + 1 >= ${maxAttempts} THEN 0 ELSE ${attempts} + 1 END`,
        lockedUntil: sql`CASE WHEN ${attempts} + 1 >= ${maxAttempts} THEN now() + make_interval(secs => ${lockSeconds}) ELSE ${iamUserTable.lockedUntil} END`,
      })
      .where(
        and(
          eq(iamUserTable.id, userId),
          or(isNull(iamUserTable.lockedUntil), sql`${iamUserTable.lockedUntil} <= now()`),
        ),
      )
      .returning({ id: iamUserTable.id });

    return rows.length > 0;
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
