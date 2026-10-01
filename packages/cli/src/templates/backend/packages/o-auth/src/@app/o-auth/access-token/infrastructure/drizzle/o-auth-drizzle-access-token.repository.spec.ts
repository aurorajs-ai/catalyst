import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';
import { OAuthDrizzleAccessTokenRepository } from './o-auth-drizzle-access-token.repository.js';

interface FakeDb {
  update: Mock;
  set: Mock;
  where: Mock;
}

/** Fake of the Drizzle update chain that records what the repository sends. */
const buildDb = (): FakeDb => {
  const db: FakeDb = {
    update: vi.fn(() => db),
    set: vi.fn(() => db),
    where: vi.fn(() => Promise.resolve()),
  };
  return db;
};

const buildRepository = (db: FakeDb): OAuthDrizzleAccessTokenRepository =>
  new OAuthDrizzleAccessTokenRepository(db as never, {} as never, {} as never);

describe('OAuthDrizzleAccessTokenRepository', () => {
  describe('revokeByIds', () => {
    it('revokes exactly the given access tokens in one statement', async () => {
      const db = buildDb();

      await buildRepository(db).revokeByIds(['acc-1', 'acc-2']);

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(db.set).toHaveBeenCalledWith({ isRevoked: true });
      const { sql, params } = new PgDialect().sqlToQuery(db.where.mock.calls[0][0] as SQL);
      expect(sql).toContain('"id" in ($1, $2)');
      expect(params).toEqual(['acc-1', 'acc-2']);
    });

    it('does nothing for an empty list', async () => {
      const db = buildDb();

      await buildRepository(db).revokeByIds([]);

      expect(db.update).not.toHaveBeenCalled();
    });
  });
});
