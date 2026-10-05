import { iamRelations } from '@app/iam/iam.relations.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import {
  DrizzleCriteria,
  MaskedPropertyQueryError,
  registerMaskedPropertySchemas,
  unsafeAllowMaskedPropertyQuery,
} from '@aurorajs.dev/core-back';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';
import { IamDrizzleUserRepository } from './iam-drizzle-user.repository.js';
import { iamUserTable } from './iam-drizzle-user.schema.js';

const USER_ID = 'usr-1111-1111-1111-111111111111';

interface FakeDb {
  update: Mock;
  set: Mock;
  where: Mock;
  returning: Mock;
}

/**
 * Fake of the Drizzle update chain. It exposes NO `select`/`transaction`: a read-then-write
 * implementation (lost update under concurrency) would throw here instead of passing.
 */
const buildDb = (returningRows: unknown[] = []): FakeDb => {
  // `where` is both the end of `resetFailedLogins` (awaited) and the middle of
  // `reserveLoginAttempt` (chained into `returning`): a thenable that also exposes `returning`.
  const db: FakeDb = {
    update: vi.fn(() => db),
    set: vi.fn(() => db),
    where: vi.fn(() => Object.assign(Promise.resolve(undefined), { returning: db.returning })),
    returning: vi.fn().mockResolvedValue(returningRows),
  };
  return db;
};

const render = (query: SQL): { sql: string; params: unknown[] } =>
  new PgDialect().sqlToQuery(query);

const buildRepository = (db: FakeDb): IamDrizzleUserRepository =>
  new IamDrizzleUserRepository(db as never, {} as never, {} as never);

describe('IamDrizzleUserRepository', () => {
  describe('reserveLoginAttempt', () => {
    it('is ONE atomic statement: the increment, the lock and the counter reset are computed in the database', async () => {
      const db = buildDb([{ id: USER_ID }]);

      await buildRepository(db).reserveLoginAttempt(USER_ID, 5, 900);

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(db.set).toHaveBeenCalledTimes(1);
      expect(db.where).toHaveBeenCalledTimes(1);
      expect(db.returning).toHaveBeenCalledTimes(1);
      const assignments = db.set.mock.calls[0][0] as { failedLoginAttempts: SQL; lockedUntil: SQL };
      expect(Object.keys(assignments).sort()).toEqual(['failedLoginAttempts', 'lockedUntil']);
    });

    it('increments, and at the limit resets the counter to 0 instead of storing the limit', async () => {
      const db = buildDb([{ id: USER_ID }]);

      await buildRepository(db).reserveLoginAttempt(USER_ID, 5, 900);

      const { failedLoginAttempts } = db.set.mock.calls[0][0] as { failedLoginAttempts: SQL };
      const { sql, params } = render(failedLoginAttempts);
      expect(sql).toContain('CASE WHEN "iam_user"."failed_login_attempts" + 1 >= $1 THEN 0');
      expect(sql).toContain('ELSE "iam_user"."failed_login_attempts" + 1 END');
      expect(params).toEqual([5]);
    });

    it('at the limit sets lockedUntil = now + lock seconds, otherwise keeps it', async () => {
      const db = buildDb([{ id: USER_ID }]);

      await buildRepository(db).reserveLoginAttempt(USER_ID, 5, 900);

      const { lockedUntil } = db.set.mock.calls[0][0] as { lockedUntil: SQL };
      const { sql, params } = render(lockedUntil);
      expect(sql).toContain('CASE WHEN "iam_user"."failed_login_attempts" + 1 >= $1');
      expect(sql).toContain('THEN now() + make_interval(secs => $2)');
      expect(sql).toContain('ELSE "iam_user"."locked_until" END');
      expect(params).toEqual([5, 900]);
    });

    it('matches only the given user while it is NOT locked, evaluated by the database clock', async () => {
      const db = buildDb([{ id: USER_ID }]);

      await buildRepository(db).reserveLoginAttempt(USER_ID, 5, 900);

      const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
      expect(sql).toContain('"id" = $1');
      expect(sql).toContain('"locked_until" is null');
      expect(sql).toContain('"locked_until" <= now()');
      expect(params).toEqual([USER_ID]);
    });

    it('returns true when the row was reserved and false when the lock filter matched nothing', async () => {
      await expect(
        buildRepository(buildDb([{ id: USER_ID }])).reserveLoginAttempt(USER_ID, 5, 900),
      ).resolves.toBe(true);
      await expect(buildRepository(buildDb([])).reserveLoginAttempt(USER_ID, 5, 900)).resolves.toBe(
        false,
      );
    });
  });

  describe('resetFailedLogins', () => {
    it('zeroes the counter and clears the lock in one statement for the given user', async () => {
      const db = buildDb();

      await buildRepository(db).resetFailedLogins(USER_ID);

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(db.set).toHaveBeenCalledWith({ failedLoginAttempts: 0, lockedUntil: null });
      const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
      expect(sql).toContain('"id" = $1');
      expect(params).toEqual([USER_ID]);
    });
  });

  describe('password-reset token', () => {
    const DIGEST = 'a'.repeat(64);
    const HASH = '$2b$10$hashhashhashhashhashhashhashhashhashhashhashhashhashha';
    const ROW = { id: USER_ID, accountId: 'acc-1', langId: 'lang-1' };

    // The REAL criteria and the REAL relations registry: the relation predicate and the
    // masked-property guard are exactly what these methods rely on, a mock would assert nothing.
    const buildRealRepository = (db: FakeDb): IamDrizzleUserRepository => {
      const repository = new IamDrizzleUserRepository(
        db as never,
        new DrizzleCriteria(),
        {} as never,
      );
      repository.relationsContext = {
        tableRelations: iamRelations.iamUser.relations as never,
        tablesRelations: iamRelations as never,
      };
      return repository;
    };

    const exemption = unsafeAllowMaskedPropertyQuery({
      aggregate: 'IamUser',
      properties: ['rememberToken'],
      reason: 'spec',
    });

    beforeAll(() => registerMaskedPropertySchemas({ IamUser: IamUserFieldSchema }));
    afterAll(() => registerMaskedPropertySchemas({}));

    describe('storePasswordResetToken', () => {
      it('is ONE UPDATE that writes the digest and a database-clock expiry', async () => {
        const db = buildDb([ROW]);

        await buildRealRepository(db).storePasswordResetToken('ana@example.com', DIGEST, 60);

        expect(db.update).toHaveBeenCalledTimes(1);
        expect(db.where).toHaveBeenCalledTimes(1);
        expect(db.returning).toHaveBeenCalledTimes(1);
        const assignments = db.set.mock.calls[0][0] as {
          rememberToken: string;
          rememberTokenExpiresAt: SQL;
        };
        expect(Object.keys(assignments).sort()).toEqual([
          'rememberToken',
          'rememberTokenExpiresAt',
        ]);
        expect(assignments.rememberToken).toBe(DIGEST);
        const { sql, params } = render(assignments.rememberTokenExpiresAt);
        expect(sql).toContain('now() + make_interval(mins => $1)');
        expect(params).toEqual([60]);
      });

      it('matches only an ACTIVE account with that email, through a relation predicate', async () => {
        const db = buildDb([ROW]);

        await buildRealRepository(db).storePasswordResetToken('ana@example.com', DIGEST, 60);

        const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
        expect(sql).toMatch(/exists/i);
        expect(sql).toContain('"email" = $');
        expect(sql).toContain('"is_active"');
        expect(params).toContain('ana@example.com');
        expect(params).toContain(true);
        expect(params).not.toContain(DIGEST);
      });

      it('returns the user id, account id and language, or null when no row matched', async () => {
        await expect(
          buildRealRepository(buildDb([ROW])).storePasswordResetToken('a@b.c', DIGEST, 60),
        ).resolves.toEqual(ROW);
        await expect(
          buildRealRepository(buildDb([])).storePasswordResetToken('a@b.c', DIGEST, 60),
        ).resolves.toBeNull();
      });
    });

    describe('consumePasswordResetToken', () => {
      const CONSUMED = { id: USER_ID, accountId: 'acc-1' };

      it('is ONE UPDATE: new hash, token and expiry cleared, failed logins and lock reset', async () => {
        const db = buildDb([CONSUMED]);

        await buildRealRepository(db).consumePasswordResetToken(DIGEST, HASH, exemption);

        expect(db.update).toHaveBeenCalledTimes(1);
        expect(db.where).toHaveBeenCalledTimes(1);
        expect(db.set).toHaveBeenCalledWith({
          password: HASH,
          rememberToken: null,
          rememberTokenExpiresAt: null,
          failedLoginAttempts: 0,
          lockedUntil: null,
        });
      });

      it('matches the digest AND an expiry still in the future by the database clock', async () => {
        const db = buildDb([CONSUMED]);

        await buildRealRepository(db).consumePasswordResetToken(DIGEST, HASH, exemption);

        const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
        expect(sql).toContain('"remember_token" = $');
        expect(sql).toContain('"remember_token_expires_at" > now()');
        expect(params).toContain(DIGEST);
        expect(params).not.toContain(HASH);
      });

      it('returns the user id and account id, or null for unknown, used, expired or superseded', async () => {
        await expect(
          buildRealRepository(buildDb([CONSUMED])).consumePasswordResetToken(
            DIGEST,
            HASH,
            exemption,
          ),
        ).resolves.toEqual(CONSUMED);
        await expect(
          buildRealRepository(buildDb([])).consumePasswordResetToken(DIGEST, HASH, exemption),
        ).resolves.toBeNull();
      });

      it('REJECTS the rememberToken predicate without the exemption and writes nothing', async () => {
        const db = buildDb([CONSUMED]);

        await expect(
          buildRealRepository(db).consumePasswordResetToken(DIGEST, HASH, undefined),
        ).rejects.toBeInstanceOf(MaskedPropertyQueryError);
        expect(db.update).not.toHaveBeenCalled();
      });

      it('REJECTS an exemption scoped to another aggregate or property', async () => {
        const db = buildDb([CONSUMED]);
        const wrongProperty = unsafeAllowMaskedPropertyQuery({
          aggregate: 'IamUser',
          properties: ['password'],
          reason: 'spec',
        });
        const wrongAggregate = unsafeAllowMaskedPropertyQuery({
          aggregate: 'OAuthAccessToken',
          properties: ['rememberToken'],
          reason: 'spec',
        });

        await expect(
          buildRealRepository(db).consumePasswordResetToken(DIGEST, HASH, wrongProperty),
        ).rejects.toBeInstanceOf(MaskedPropertyQueryError);
        await expect(
          buildRealRepository(db).consumePasswordResetToken(DIGEST, HASH, wrongAggregate),
        ).rejects.toBeInstanceOf(MaskedPropertyQueryError);
        expect(db.update).not.toHaveBeenCalled();
      });
    });
  });
  describe('two-factor state', () => {
    const NOW_SECONDS = 1_111_111_109.25;
    const USER_ROW = {
      id: USER_ID,
      accountId: 'acc-1',
      isTwoFactorAuthenticationEnabled: true,
      twoFactorAuthenticationSecret: 'ciphertext',
    };

    interface TxCall {
      op: 'select-user' | 'select-account' | 'update';
      table?: unknown;
      where?: SQL;
      lock?: string;
      set?: Record<string, unknown>;
    }

    /**
     * Fake of a Drizzle transaction that records the ORDER of what runs on it. The outer `db`
     * exposes only `transaction`, so any read or write outside the transaction throws.
     */
    const buildTxDb = (opts: {
      userRows?: unknown[];
      accountRows?: unknown[];
    }): { db: { transaction: Mock }; calls: TxCall[]; tx: Record<string, Mock> } => {
      const calls: TxCall[] = [];
      const userRows = opts.userRows ?? [{ user: USER_ROW, nowSeconds: NOW_SECONDS }];
      const accountRows = opts.accountRows ?? [{ isActive: true, type: 'USER', username: 'ana' }];

      const select = vi.fn((selection?: Record<string, unknown>) => {
        const call: TxCall = {
          op: selection && 'user' in selection ? 'select-user' : 'select-account',
        };
        const rows = call.op === 'select-user' ? userRows : accountRows;
        const builder: Record<string, unknown> = {
          from: (table: unknown) => ((call.table = table), builder),
          // Awaited directly (account read) or locked first (user read), like the real builder.
          where: (where: SQL) => {
            call.where = where;
            calls.push(call);
            return Object.assign(Promise.resolve(rows), {
              for: (lock: string) => ((call.lock = lock), Promise.resolve(rows)),
            });
          },
        };
        return builder;
      });

      const update = vi.fn((table: unknown) => {
        const call: TxCall = { op: 'update', table };
        const builder: Record<string, unknown> = {
          set: (set: Record<string, unknown>) => ((call.set = set), builder),
          where: (where: SQL) => {
            call.where = where;
            calls.push(call);
            return Promise.resolve(undefined);
          },
        };
        return builder;
      });

      const tx = { select, update };
      const db = {
        transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
      };

      return { db, calls, tx };
    };

    describe('withLockedTwoFactorState', () => {
      it('locks the user row FOR UPDATE inside a transaction, by id only, before anything is written', async () => {
        const { db, calls } = buildTxDb({});

        await buildRepository(db as never).withLockedTwoFactorState(USER_ID, () => ({
          patch: { twoFactorAuthenticationFailedAttempts: 1 },
        }));

        expect(db.transaction).toHaveBeenCalledTimes(1);
        const [lockRead, , write] = calls;
        expect(lockRead.op).toBe('select-user');
        expect(lockRead.lock).toBe('update');
        expect(write.op).toBe('update');
        const { sql, params } = render(lockRead.where as SQL);
        expect(sql).toContain('"id" = $1');
        expect(params).toEqual([USER_ID]);
      });

      it('hands the decision callback the row, the database clock and the account state', async () => {
        const { db } = buildTxDb({
          accountRows: [{ isActive: false, type: 'USER', username: 'ana' }],
        });
        const callback = vi.fn(() => ({ patch: null }));

        await buildRepository(db as never).withLockedTwoFactorState(USER_ID, callback);

        expect(callback).toHaveBeenCalledWith({
          user: USER_ROW,
          nowMs: NOW_SECONDS * 1000,
          accountIsActive: false,
          accountType: 'USER',
          accountUsername: 'ana',
        });
      });

      it('writes the patch the callback returns, on the same transaction and for the same user', async () => {
        const { db, calls } = buildTxDb({});
        const patch = { twoFactorAuthenticationLastUsedStep: 37_037_037 };

        await buildRepository(db as never).withLockedTwoFactorState(USER_ID, () => ({ patch }));

        const write = calls.find((call) => call.op === 'update')!;
        expect(write.table).toBe(iamUserTable);
        expect(write.set).toEqual(patch);
        expect(render(write.where as SQL).params).toEqual([USER_ID]);
      });

      it('writes nothing when the callback returns no patch', async () => {
        const { db, calls } = buildTxDb({});

        await buildRepository(db as never).withLockedTwoFactorState(USER_ID, () => ({
          patch: null,
        }));

        expect(calls.some((call) => call.op === 'update')).toBe(false);
      });

      it('returns the callback result', async () => {
        const { db } = buildTxDb({});

        const result = await buildRepository(db as never).withLockedTwoFactorState(USER_ID, () => ({
          patch: null,
          outcome: 'accepted',
        }));

        expect(result).toEqual({ patch: null, outcome: 'accepted' });
      });

      it('does not write when the callback throws, so the transaction rolls back', async () => {
        const { db, calls } = buildTxDb({});

        await expect(
          buildRepository(db as never).withLockedTwoFactorState(USER_ID, () => {
            throw new Error('decrypt failed');
          }),
        ).rejects.toThrow('decrypt failed');
        expect(calls.some((call) => call.op === 'update')).toBe(false);
      });

      it('returns null without calling the callback when the user does not exist', async () => {
        const { db } = buildTxDb({ userRows: [] });
        const callback = vi.fn();

        await expect(
          buildRepository(db as never).withLockedTwoFactorState(USER_ID, callback),
        ).resolves.toBeNull();
        expect(callback).not.toHaveBeenCalled();
      });
    });

    describe('storeTwoFactorChallenge', () => {
      it('writes the digest and a database-clock expiry for the user, overwriting any previous pair', async () => {
        const db = buildDb();

        await buildRepository(db).storeTwoFactorChallenge(USER_ID, 'd'.repeat(64), 600);

        expect(db.update).toHaveBeenCalledTimes(1);
        const assignments = db.set.mock.calls[0][0] as {
          twoFactorAuthenticationChallengeHash: string;
          twoFactorAuthenticationChallengeExpiresAt: SQL;
        };
        expect(Object.keys(assignments).sort()).toEqual([
          'twoFactorAuthenticationChallengeExpiresAt',
          'twoFactorAuthenticationChallengeHash',
        ]);
        expect(assignments.twoFactorAuthenticationChallengeHash).toBe('d'.repeat(64));
        const { sql, params } = render(assignments.twoFactorAuthenticationChallengeExpiresAt);
        expect(sql).toContain('now() + make_interval(secs => $1)');
        expect(params).toEqual([600]);
        expect(render(db.where.mock.calls[0][0] as SQL).params).toEqual([USER_ID]);
      });
    });

    describe('storePendingTwoFactorSecret', () => {
      it('stores the ciphertext only while 2FA is NOT active, in one conditional statement', async () => {
        const db = buildDb([{ id: USER_ID }]);

        const stored = await buildRepository(db).storePendingTwoFactorSecret(USER_ID, 'cipher');

        expect(stored).toBe(true);
        expect(db.set).toHaveBeenCalledWith({ twoFactorAuthenticationSecret: 'cipher' });
        const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
        expect(sql).toContain('"id" = $1');
        expect(sql).toContain('"is_two_factor_authentication_enabled" = $2');
        expect(params).toEqual([USER_ID, false]);
      });

      it('answers false when no row matched (2FA already active)', async () => {
        await expect(
          buildRepository(buildDb([])).storePendingTwoFactorSecret(USER_ID, 'cipher'),
        ).resolves.toBe(false);
      });
    });

    describe('resetTwoFactor', () => {
      it('clears the flag, the secret, the codes, the step, the counter, the lock and the challenge', async () => {
        const db = buildDb();

        await buildRepository(db).resetTwoFactor(USER_ID);

        expect(db.set).toHaveBeenCalledWith({
          isTwoFactorAuthenticationEnabled: false,
          twoFactorAuthenticationSecret: null,
          twoFactorAuthenticationLastUsedStep: null,
          twoFactorAuthenticationFailedAttempts: 0,
          twoFactorAuthenticationLockedUntil: null,
          twoFactorAuthenticationRecoveryCodes: null,
          twoFactorAuthenticationChallengeHash: null,
          twoFactorAuthenticationChallengeExpiresAt: null,
        });
        expect(render(db.where.mock.calls[0][0] as SQL).params).toEqual([USER_ID]);
      });
    });

    describe('findTwoFactorSummaryByAccountId', () => {
      const buildSelectDb = (rows: unknown[]) => {
        const where = vi.fn().mockResolvedValue(rows);
        const innerJoin = vi.fn(() => ({ where }));
        const from = vi.fn(() => ({ innerJoin }));
        return { db: { select: vi.fn(() => ({ from })) }, where };
      };

      it('reads the user by ACCOUNT id (never by a masked column) and counts the unused recovery codes', async () => {
        const { db, where } = buildSelectDb([
          {
            userId: USER_ID,
            username: 'ana',
            accountType: 'USER',
            accountIsActive: true,
            isEnabled: true,
            hasSecret: true,
            recoveryCodes: JSON.stringify(['a', 'b', 'c']),
          },
        ]);

        const summary = await buildRepository(db as never).findTwoFactorSummaryByAccountId('acc-1');

        expect(summary).toEqual({
          userId: USER_ID,
          username: 'ana',
          accountType: 'USER',
          accountIsActive: true,
          isEnabled: true,
          hasPendingSecret: true,
          remainingRecoveryCodes: 3,
        });
        expect(render(where.mock.calls[0][0] as SQL).params).toEqual(['acc-1']);
      });

      it('counts zero codes when the column is null, and returns null for an account without user', async () => {
        const row = {
          userId: USER_ID,
          username: 'ana',
          accountType: 'USER',
          accountIsActive: true,
          isEnabled: false,
          hasSecret: false,
          recoveryCodes: null,
        };

        await expect(
          buildRepository(buildSelectDb([row]).db as never).findTwoFactorSummaryByAccountId('a'),
        ).resolves.toMatchObject({ remainingRecoveryCodes: 0, hasPendingSecret: false });
        await expect(
          buildRepository(buildSelectDb([]).db as never).findTwoFactorSummaryByAccountId('a'),
        ).resolves.toBeNull();
      });
    });
  });
});
