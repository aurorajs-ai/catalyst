import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';
import { OAuthDrizzleRefreshTokenRepository } from './o-auth-drizzle-refresh-token.repository.js';

const REFRESH_ID = 'ref-1111-1111-1111-111111111111';
const FAMILY_ID = 'fam-1111-1111-1111-111111111111';

interface FakeDb {
  update: Mock;
  set: Mock;
  where: Mock;
  returning: Mock;
}

/** Fake of the Drizzle update chain that records what the repository sends. */
const buildDb = (...resultsPerCall: unknown[][]): FakeDb => {
  const db: FakeDb = {
    update: vi.fn(() => db),
    set: vi.fn(() => db),
    where: vi.fn(() => db),
    returning: vi.fn(),
  };
  for (const rows of resultsPerCall) db.returning.mockResolvedValueOnce(rows);
  return db;
};

const render = (condition: SQL): { sql: string; params: unknown[] } =>
  new PgDialect().sqlToQuery(condition);

const buildRepository = (db: FakeDb): OAuthDrizzleRefreshTokenRepository =>
  new OAuthDrizzleRefreshTokenRepository(db as never, {} as never, {} as never);

describe('OAuthDrizzleRefreshTokenRepository', () => {
  describe('revokeIfActive', () => {
    it('revokes the row and returns true when it was still active', async () => {
      const db = buildDb([{ id: REFRESH_ID }]);

      await expect(buildRepository(db).revokeIfActive(REFRESH_ID)).resolves.toBe(true);

      expect(db.set).toHaveBeenCalledWith({ isRevoked: true });
    });

    it('returns false when no row was updated (already revoked or concurrent rotation)', async () => {
      const db = buildDb([]);

      await expect(buildRepository(db).revokeIfActive(REFRESH_ID)).resolves.toBe(false);
    });

    it('is a conditional update: only a row whose is_revoked is still false matches', async () => {
      const db = buildDb([{ id: REFRESH_ID }]);

      await buildRepository(db).revokeIfActive(REFRESH_ID);

      const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
      expect(sql).toContain('"id" = $1');
      expect(sql).toContain('"is_revoked" = $2');
      expect(params).toEqual([REFRESH_ID, false]);
    });

    it('returns true once and false on the second call over the same row', async () => {
      const db = buildDb([{ id: REFRESH_ID }], []);
      const repository = buildRepository(db);

      await expect(repository.revokeIfActive(REFRESH_ID)).resolves.toBe(true);
      await expect(repository.revokeIfActive(REFRESH_ID)).resolves.toBe(false);
    });
  });

  describe('revokeFamily', () => {
    it('revokes every row of the family and returns the paired access token ids', async () => {
      const db = buildDb([{ accessTokenId: 'acc-1' }, { accessTokenId: 'acc-2' }]);

      await expect(buildRepository(db).revokeFamily(FAMILY_ID)).resolves.toEqual([
        'acc-1',
        'acc-2',
      ]);

      expect(db.set).toHaveBeenCalledWith({ isRevoked: true });
      const { sql, params } = render(db.where.mock.calls[0][0] as SQL);
      expect(sql).toContain('"family_id" = $1');
      expect(params).toEqual([FAMILY_ID]);
    });

    it('returns an empty list when the family has no rows', async () => {
      const db = buildDb([]);

      await expect(buildRepository(db).revokeFamily(FAMILY_ID)).resolves.toEqual([]);
    });
  });
});
