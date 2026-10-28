import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';

import { ToolsDrizzleMailboxRepository } from './tools-drizzle-mailbox.repository.js';

const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

interface FakeDb {
  update: Mock;
  set: Mock;
  where: Mock;
  returning: Mock;
}

/**
 * Fake of the Drizzle update chain. It exposes NO `select`/`transaction`: a read-then-write
 * implementation (two reports both seeing the old status) would throw here instead of passing.
 */
const buildDb = (returningRows: unknown[]): FakeDb => {
  const db: FakeDb = {
    update: vi.fn(() => db),
    set: vi.fn(() => db),
    where: vi.fn(() => db),
    returning: vi.fn().mockResolvedValue(returningRows),
  };
  return db;
};

const render = (query: SQL): { sql: string; params: unknown[] } =>
  new PgDialect().sqlToQuery(query);

const buildRepository = (db: FakeDb) =>
  new ToolsDrizzleMailboxRepository(db as never, {} as never, {} as never);

describe('ToolsDrizzleMailboxRepository.markInboundCredentialsRejected', () => {
  it('answers true when its statement changed the row', async () => {
    const db = buildDb([{ id: MAILBOX_ID }]);

    await expect(buildRepository(db).markInboundCredentialsRejected(MAILBOX_ID)).resolves.toBe(
      true,
    );
  });

  it('answers false when the row was already in CONNECTION_ERROR, so no row matched', async () => {
    const db = buildDb([]);

    await expect(buildRepository(db).markInboundCredentialsRejected(MAILBOX_ID)).resolves.toBe(
      false,
    );
  });

  it('is ONE conditional statement: the transition is decided by the WHERE, not by a prior read', async () => {
    const db = buildDb([{ id: MAILBOX_ID }]);

    await buildRepository(db).markInboundCredentialsRejected(MAILBOX_ID);

    expect(db.update).toHaveBeenCalledTimes(1);
    expect(db.set).toHaveBeenCalledWith({ inboundStatus: 'CONNECTION_ERROR' });
    const condition = render(db.where.mock.calls[0][0] as SQL);
    expect(condition.sql).toContain('"inbound_status" IS DISTINCT FROM');
    expect(condition.sql).toContain('"id" =');
    expect(condition.params).toEqual(expect.arrayContaining([MAILBOX_ID, 'CONNECTION_ERROR']));
  });
});
