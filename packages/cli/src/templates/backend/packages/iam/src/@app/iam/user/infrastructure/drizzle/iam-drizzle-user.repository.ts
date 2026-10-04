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
  type MaskedPropertyQueryExemption,
  type QueryStatement,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, or, type SQL, sql } from 'drizzle-orm';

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

  /**
   * Stores the digest of a password-reset token and its expiry for the user of an ACTIVE account
   * with that email, in ONE statement: the lookup and the write cannot diverge, and an unknown
   * email costs the same single round trip as a known one. The expiry uses the database clock.
   * The email filter is a relation predicate (no masked property, so no exemption); a second
   * call overwrites the pair, which supersedes the previous link. No row means unknown or
   * inactive.
   *
   * Manually maintained.
   */
  async storePasswordResetToken(
    email: string,
    digest: string,
    ttlMinutes: number,
  ): Promise<{ id: string; accountId: string; langId: string | null } | null> {
    const translation = this.translateStatement({
      where: { account: { email: { eq: email }, isActive: { eq: true } } },
    });

    const rows = await this.db
      .update(iamUserTable)
      .set({
        rememberToken: digest,
        rememberTokenExpiresAt: sql`now() + make_interval(mins => ${ttlMinutes})`,
      })
      .where(this.compileWhereSql(translation) as SQL)
      .returning({
        id: iamUserTable.id,
        accountId: iamUserTable.accountId,
        langId: iamUserTable.langId,
      });

    return rows[0] ?? null;
  }

  /**
   * Consumes a password-reset token in ONE statement that checks it and spends it: the new
   * password hash is written, the token and its expiry are cleared, and the failed-login counter
   * and the lock are reset (a reset is the second unlock path of BR-IAM-USER-003). Postgres
   * re-checks the WHERE on a second concurrent statement after the first commits, so the token
   * works once without a transaction. No row means unknown, used, expired or superseded; the
   * caller cannot tell which, by design.
   *
   * The filter references `rememberToken`, a masked property: the statement goes through the
   * masked-property guard and passes only with the caller's exemption (BR-IAM-USER-002).
   *
   * Manually maintained.
   */
  async consumePasswordResetToken(
    digest: string,
    passwordHash: string,
    exemption?: MaskedPropertyQueryExemption,
  ): Promise<{ id: string; accountId: string } | null> {
    const statement: QueryStatement = { where: { rememberToken: { eq: digest } } };
    this.assertQueryAvoidsMaskedProperties(statement, exemption);
    const translation = this.translateStatement(statement);

    const rows = await this.db
      .update(iamUserTable)
      .set({
        password: passwordHash,
        rememberToken: null,
        rememberTokenExpiresAt: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
      .where(
        and(
          this.compileWhereSql(translation) as SQL,
          sql`${iamUserTable.rememberTokenExpiresAt} > now()`,
        ),
      )
      .returning({ id: iamUserTable.id, accountId: iamUserTable.accountId });

    return rows[0] ?? null;
  }
}
