/**
 * E2E — the audit record and the change commit or roll back together (change
 * `add-transactional-data-auditing`, task 10.1, design D1).
 *
 * Boots the real `AppModule` and writes `iam/role` (an audited module) through its real
 * repository inside an open request context. Each failure case has a control that succeeds, so
 * "no record" cannot pass because auditing is simply off.
 *
 * FIXTURE ISOLATION. The roles and the records of the suite are removed in `afterAll`; nothing
 * else is read or deleted.
 */
import { IamDrizzleRoleRepository } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.repository.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { AuditingDataChangeWriterAdapter } from '@bridges/auditing/data-change/adapters/index.js';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { bootAuditingApp, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const ROLLED_BACK_ROLE_ID = randomUUID();
const COMMITTED_ROLE_ID = randomUUID();
const FAILED_RECORD_ROLE_ID = randomUUID();
const ROLE_IDS = [ROLLED_BACK_ROLE_ID, COMMITTED_ROLE_ID, FAILED_RECORD_ROLE_ID];
const ORIGINAL_NAME = 'e2e-atomicity-original';
const CORRELATION_ID = `e2e-atomicity-${randomUUID()}`;
const SEEDED_RECORD_ID = randomUUID();

describe('auditing data-change — atomicity with the audited write (e2e)', () => {
  let e2e: AuditingE2eApp;
  let roles: IamDrizzleRoleRepository;

  /** Runs `fn` in a system request context, the way a job or a seeder does. */
  const inContext = <T>(fn: () => Promise<T>): Promise<T> =>
    RequestContext.run(
      {
        correlationId: CORRELATION_ID,
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'e2e.atomicity' },
        impersonatedBy: null,
        tenants: [],
      },
      fn,
    );

  const roleName = async (id: string): Promise<string | undefined> =>
    (await e2e.db.execute<{ name: string }>(sql`SELECT name FROM iam_role WHERE id = ${id}`))
      .rows[0]?.name;

  const updateRecords = async (id: string) =>
    (
      await e2e.db.execute<{ id: string }>(
        sql`SELECT id FROM auditing_data_change WHERE model_name = 'IamRole' AND auditable_id = ${id} AND event = 'UPDATED'`,
      )
    ).rows;

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    roles = e2e.app.get(IamDrizzleRoleRepository, { strict: false });

    for (const id of ROLE_IDS) {
      await e2e.db.execute(
        sql`INSERT INTO iam_role (id, name, is_master, created_at) VALUES (${id}, ${ORIGINAL_NAME}, false, NOW())`,
      );
    }
  }, 60_000);

  afterAll(async () => {
    if (e2e) {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE correlation_id = ${CORRELATION_ID} OR id = ${SEEDED_RECORD_ID}`,
      );
      for (const id of ROLE_IDS) {
        await e2e.db.execute(sql`DELETE FROM iam_role WHERE id = ${id}`);
      }
    }
    await e2e?.close();
  }, 30_000);

  it('leaves neither the change nor its record when the caller transaction is rolled back', async () => {
    await expect(
      inContext(() =>
        e2e.db.transaction(async (tx) => {
          await roles.updateById(
            { id: ROLLED_BACK_ROLE_ID, name: 'e2e-atomicity-rolled-back' },
            { updateByIdOptions: { transaction: tx } },
          );
          throw new Error('handler failed after the audited write');
        }),
      ),
    ).rejects.toThrow('handler failed after the audited write');

    expect(await roleName(ROLLED_BACK_ROLE_ID)).toBe(ORIGINAL_NAME);
    expect(await updateRecords(ROLLED_BACK_ROLE_ID)).toEqual([]);
  });

  it('persists the change and its record when the same transaction commits (control)', async () => {
    await inContext(() =>
      e2e.db.transaction(async (tx) => {
        await roles.updateById(
          { id: COMMITTED_ROLE_ID, name: 'e2e-atomicity-committed' },
          { updateByIdOptions: { transaction: tx } },
        );
      }),
    );

    expect(await roleName(COMMITTED_ROLE_ID)).toBe('e2e-atomicity-committed');
    expect(await updateRecords(COMMITTED_ROLE_ID)).toHaveLength(1);
  });

  it('rolls the change back when the record insert fails and no caller transaction exists', async () => {
    // A record whose id already exists breaks the primary key inside the write's own transaction.
    await e2e.db.execute(sql`
      INSERT INTO auditing_data_change (id, event, model_path, model_name, tenant_ids, correlation_id, created_at)
      VALUES (${SEEDED_RECORD_ID}, 'CREATED', 'e2e/fixture', 'E2eFixture', ARRAY[]::uuid[], ${CORRELATION_ID}, NOW())
    `);
    const writer = e2e.app.get(AuditingDataChangeWriterAdapter, { strict: false });
    const write = writer.write.bind(writer);
    const spy = vi.spyOn(writer, 'write').mockImplementation((records, options) =>
      write(
        records.map((record) => ({ ...record, id: SEEDED_RECORD_ID })),
        options,
      ),
    );

    try {
      await expect(
        inContext(() =>
          roles.updateById({ id: FAILED_RECORD_ROLE_ID, name: 'e2e-atomicity-failed-record' }),
        ),
      ).rejects.toThrow();
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }

    expect(await roleName(FAILED_RECORD_ROLE_ID)).toBe(ORIGINAL_NAME);
    expect(await updateRecords(FAILED_RECORD_ROLE_ID)).toEqual([]);
  });
});
