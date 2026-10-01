import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';
import { IamDrizzleUserRepository } from './iam-drizzle-user.repository.js';

const USER_ID = 'usr-1111-1111-1111-111111111111';

interface FakeDb {
  update: Mock;
  set: Mock;
  where: Mock;
}

/**
 * Fake of the Drizzle update chain. It exposes NO `select`/`transaction`: a read-then-write
 * implementation (lost update under concurrency) would throw here instead of passing.
 */
const buildDb = (): FakeDb => {
  const db: FakeDb = {
    update: vi.fn(() => db),
    set: vi.fn(() => db),
    where: vi.fn().mockResolvedValue(undefined),
  };
  return db;
};

const render = (query: SQL): { sql: string; params: unknown[] } =>
  new PgDialect().sqlToQuery(query);

const buildRepository = (db: FakeDb): IamDrizzleUserRepository =>
  new IamDrizzleUserRepository(db as never, {} as never, {} as never);

describe('IamDrizzleUserRepository', () => {
  describe('recordFailedLogin', () => {
    it('is ONE atomic statement: the increment, the lock and the counter reset are computed in the database', async () => {
      const db = buildDb();

      await buildRepository(db).recordFailedLogin(USER_ID, 5, 900);

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(db.set).toHaveBeenCalledTimes(1);
      expect(db.where).toHaveBeenCalledTimes(1);
      const assignments = db.set.mock.calls[0][0] as { failedLoginAttempts: SQL; lockedUntil: SQL };
      expect(Object.keys(assignments).sort()).toEqual(['failedLoginAttempts', 'lockedUntil']);
    });

    it('increments, and at the limit resets the counter to 0 instead of storing the limit', async () => {
      const db = buildDb();

      await buildRepository(db).recordFailedLogin(USER_ID, 5, 900);

      const { failedLoginAttempts } = db.set.mock.calls[0][0] as { failedLoginAttempts: SQL };
      const { sql, params } = render(failedLoginAttempts);
      expect(sql).toContain('CASE WHEN "iam_user"."failed_login_attempts" + 1 >= $1 THEN 0');
      expect(sql).toContain('ELSE "iam_user"."failed_login_attempts" + 1 END');
      expect(params).toEqual([5]);
    });

    it('at the limit sets lockedUntil = now + lock seconds, otherwise keeps it', async () => {
      const db = buildDb();

      await buildRepository(db).recordFailedLogin(USER_ID, 5, 900);

      const { lockedUntil } = db.set.mock.calls[0][0] as { lockedUntil: SQL };
      const { sql, params } = render(lockedUntil);
      expect(sql).toContain('CASE WHEN "iam_user"."failed_login_attempts" + 1 >= $1');
      expect(sql).toContain('THEN now() + make_interval(secs => $2)');
      expect(sql).toContain('ELSE "iam_user"."locked_until" END');
      expect(params).toEqual([5, 900]);
    });

    it('targets only the given user', async () => {
      const db = buildDb();

      await buildRepository(db).recordFailedLogin(USER_ID, 5, 900);

      const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
      expect(sql).toContain('"id" = $1');
      expect(params).toEqual([USER_ID]);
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
});
