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
});
