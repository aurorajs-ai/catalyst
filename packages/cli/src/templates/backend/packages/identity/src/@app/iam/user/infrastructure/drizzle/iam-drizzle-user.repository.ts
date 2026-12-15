/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import {
  IamCreateUserInput,
  IamUpdateUserByIdInput,
  IamUpdateUsersInput,
  IamUser,
} from '@api/graphql.js';
import { iamAccountTable } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.js';
import type { IamTwoFactorPatch } from '@app/iam/shared/index.js';
import { iamUserTable } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
  type MaskedPropertyQueryExemption,
  type QueryStatement,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, or, type SQL, sql } from 'drizzle-orm';

/** Row snapshot `withLockedTwoFactorState` hands to its decision callback. */
export interface IamTwoFactorSnapshot {
  user: typeof iamUserTable.$inferSelect;
  /** Epoch ms of the database clock at the moment of the read. */
  nowMs: number;
  accountIsActive: boolean;
  accountType: string | null;
  accountUsername: string | null;
}

export interface IamTwoFactorSummary {
  userId: string;
  username: string;
  accountType: string;
  accountIsActive: boolean;
  isEnabled: boolean;
  hasPendingSecret: boolean;
  remainingRecoveryCodes: number;
}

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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamUserTable;
    this.queryKey = 'iamUser';
    this.aggregateName = 'IamUser';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [
        'password',
        'twoFactorAuthenticationSecret',
        'twoFactorAuthenticationRecoveryCodes',
        'twoFactorAuthenticationChallengeHash',
        'rememberToken',
      ],
    };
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
   * masked-property guard and passes only with the caller's exemption (BR-IAM-USER-016).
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

  /**
   * Runs one second-factor decision as ONE transaction: reads the user row `SELECT … FOR UPDATE`
   * (a concurrent verification of the same user waits here, so a code, a recovery code or a
   * challenge cannot be accepted twice), hands the snapshot to `decide`, and writes the patch it
   * returns before commit. The snapshot carries the DATABASE clock, so a challenge or a lock is
   * judged on the same clock that wrote it. `decide` throwing rolls the whole thing back. Returns
   * `null` when the user does not exist. The statement filters by id only: never on a masked
   * column (BR-IAM-USER-016). First `FOR UPDATE` of the backend: a lock is needed because the
   * decision reads state it then rewrites, which no single conditional UPDATE can express.
   *
   * Manually maintained.
   */
  async withLockedTwoFactorState<R extends { patch: IamTwoFactorPatch | null }>(
    userId: string,
    decide: (snapshot: IamTwoFactorSnapshot) => R | Promise<R>,
  ): Promise<R | null> {
    return (await this.db.transaction!(async (tx) => {
      const locked = await tx
        .select({
          user: iamUserTable,
          nowSeconds: sql<number>`extract(epoch from now())::float8`,
        })
        .from(iamUserTable)
        .where(eq(iamUserTable.id, userId))
        .for('update');
      const row = locked[0];
      if (!row) return null;

      const accounts = await tx
        .select({
          isActive: iamAccountTable.isActive,
          type: iamAccountTable.type,
          username: iamAccountTable.username,
        })
        .from(iamAccountTable)
        .where(eq(iamAccountTable.id, row.user.accountId));

      const decision = await decide({
        user: row.user,
        nowMs: row.nowSeconds * 1000,
        accountIsActive: accounts[0]?.isActive ?? false,
        accountType: accounts[0]?.type ?? null,
        accountUsername: accounts[0]?.username ?? null,
      });

      if (decision.patch) {
        await tx.update(iamUserTable).set(decision.patch).where(eq(iamUserTable.id, userId));
      }

      return decision;
    })) as R | null;
  }

  /**
   * Stores the digest of a sign-in second-factor challenge and its expiry (database clock). A new
   * call overwrites the pair, which supersedes the previous challenge (one live per user).
   *
   * Manually maintained.
   */
  async storeTwoFactorChallenge(userId: string, digest: string, ttlSeconds: number): Promise<void> {
    await this.db
      .update(iamUserTable)
      .set({
        twoFactorAuthenticationChallengeHash: digest,
        twoFactorAuthenticationChallengeExpiresAt: sql`now() + make_interval(secs => ${ttlSeconds})`,
      })
      .where(eq(iamUserTable.id, userId));
  }

  /**
   * Stores the (already encrypted) pending TOTP secret, replacing any previous one, only while
   * 2FA is not active — the condition and the write are one statement, so an activation that
   * lands in between cannot have its secret replaced. `false` means 2FA is already active.
   *
   * Manually maintained.
   */
  async storePendingTwoFactorSecret(userId: string, ciphertext: string): Promise<boolean> {
    const rows = await this.db
      .update(iamUserTable)
      .set({ twoFactorAuthenticationSecret: ciphertext })
      .where(
        and(eq(iamUserTable.id, userId), eq(iamUserTable.isTwoFactorAuthenticationEnabled, false)),
      )
      .returning({ id: iamUserTable.id });

    return rows.length > 0;
  }

  /**
   * Administrator reset: back to "2FA never configured". Not serialized with the verification
   * transaction on purpose — it is unconditional, so whichever commits last leaves the user reset
   * or freshly verified, both valid states.
   *
   * Manually maintained.
   */
  async resetTwoFactor(userId: string): Promise<void> {
    await this.db
      .update(iamUserTable)
      .set({
        isTwoFactorAuthenticationEnabled: false,
        twoFactorAuthenticationSecret: null,
        twoFactorAuthenticationLastUsedStep: null,
        twoFactorAuthenticationFailedAttempts: 0,
        twoFactorAuthenticationLockedUntil: null,
        twoFactorAuthenticationRecoveryCodes: null,
        twoFactorAuthenticationChallengeHash: null,
        twoFactorAuthenticationChallengeExpiresAt: null,
      })
      .where(eq(iamUserTable.id, userId));
  }

  /**
   * What the second-factor operations need to know about an account's user, read by ACCOUNT id
   * (no masked column in the filter). The recovery codes are counted here and never returned,
   * and the secret is reduced to "is there one".
   *
   * Manually maintained.
   */
  async findTwoFactorSummaryByAccountId(accountId: string): Promise<IamTwoFactorSummary | null> {
    const rows = await this.db
      .select({
        userId: iamUserTable.id,
        username: iamAccountTable.username,
        accountType: iamAccountTable.type,
        accountIsActive: iamAccountTable.isActive,
        isEnabled: iamUserTable.isTwoFactorAuthenticationEnabled,
        hasSecret: sql<boolean>`${iamUserTable.twoFactorAuthenticationSecret} IS NOT NULL`,
        recoveryCodes: iamUserTable.twoFactorAuthenticationRecoveryCodes,
      })
      .from(iamUserTable)
      .innerJoin(iamAccountTable, eq(iamAccountTable.id, iamUserTable.accountId))
      .where(eq(iamUserTable.accountId, accountId));
    const row = rows[0];
    if (!row) return null;

    return {
      userId: row.userId,
      username: row.username,
      accountType: row.accountType,
      accountIsActive: row.accountIsActive,
      isEnabled: row.isEnabled,
      hasPendingSecret: row.hasSecret,
      remainingRecoveryCodes: row.recoveryCodes
        ? (JSON.parse(row.recoveryCodes) as string[]).length
        : 0,
    };
  }
}
