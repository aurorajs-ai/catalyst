/**
 * E2E — the data-change audit log is read-only and permission-gated (change
 * `add-transactional-data-auditing`, task 6.4).
 *
 * Boots the real `AppModule` and proves: no create, update, upsert or delete operation exists, in
 * GraphQL or in REST; an account without `auditing.dataChange.get` is refused; a reader with it
 * sees a record written by a system actor.
 *
 * FIXTURE ISOLATION. The accounts and the record are owned by the suite and removed in `afterAll`.
 */
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import {
  bootAuditingApp,
  insertAccount,
  insertDataChange,
  type AuditingE2eApp,
} from './auditing-e2e.fixture.js';

const RUN_CORRELATION = `e2e-read-only-${randomUUID()}`;
const READER_ID = randomUUID();
const NO_PERMISSION_ID = randomUUID();
const WRITER_ID = randomUUID();

const WRITE_PERMISSIONS = [
  'auditing.dataChange.create',
  'auditing.dataChange.update',
  'auditing.dataChange.upsert',
  'auditing.dataChange.delete',
];

describe('auditing data-change — read-only API (e2e)', () => {
  let e2e: AuditingE2eApp;
  let readerToken: string;
  let noPermissionToken: string;
  let writerToken: string;
  let recordId: string;

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    await insertAccount(e2e.db, READER_ID, 'reader', ['auditing.dataChange.get']);
    await insertAccount(e2e.db, NO_PERMISSION_ID, 'none', ['iam.role.get']);
    await insertAccount(e2e.db, WRITER_ID, 'writer', [
      'auditing.dataChange.get',
      ...WRITE_PERMISSIONS,
    ]);
    recordId = await insertDataChange(e2e.db, { correlationId: RUN_CORRELATION });
    readerToken = await e2e.tokenFor(READER_ID);
    noPermissionToken = await e2e.tokenFor(NO_PERMISSION_ID);
    writerToken = await e2e.tokenFor(WRITER_ID);
  }, 60_000);

  afterAll(async () => {
    if (!e2e) return;
    try {
      await e2e.db.execute(
        sql`DELETE FROM auditing_data_change WHERE correlation_id = ${RUN_CORRELATION}`,
      );
      await e2e.db.execute(
        sql`DELETE FROM iam_account WHERE id IN (${READER_ID}, ${NO_PERMISSION_ID}, ${WRITER_ID})`,
      );
    } finally {
      await e2e.close();
    }
  }, 30_000);

  const WRITE_MUTATIONS = [
    'auditingCreateDataChange',
    'auditingCreateDataChanges',
    'auditingUpdateDataChangeById',
    'auditingUpdateDataChanges',
    'auditingUpsertDataChange',
    'auditingDeleteDataChangeById',
    'auditingDeleteDataChanges',
  ];

  it('control: a mutation that does exist reports a missing argument, not a missing field', async () => {
    const res = await e2e.graphql(writerToken, 'mutation { iamCreateRole { id } }');

    expect(res.body.errors?.[0]?.message).not.toMatch(/Cannot query field/);
  });

  it.each(WRITE_MUTATIONS)(
    'GraphQL has no %s mutation, even for a holder of write permissions',
    async (name) => {
      const res = await e2e.graphql(writerToken, `mutation { ${name} }`);

      expect(res.body.errors?.[0]?.message).toMatch(/Cannot query field/);
    },
  );

  it.each([
    ['post', '/auditing/data-change/create'],
    ['post', '/auditing/data-changes/create'],
    ['put', '/auditing/data-change/update'],
    ['put', '/auditing/data-changes/update'],
    ['put', '/auditing/data-change/upsert'],
    ['delete', `/auditing/data-change/delete/${randomUUID()}`],
    ['delete', '/auditing/data-changes/delete'],
  ] as const)('REST has no %s %s route', async (method, path) => {
    await request(e2e.app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${writerToken}`)
      .expect(404);
  });

  it('refuses a read without auditing.dataChange.get (403)', async () => {
    await request(e2e.app.getHttpServer())
      .post('/auditing/data-changes/get')
      .set('Authorization', `Bearer ${noPermissionToken}`)
      .send({ query: { where: { correlationId: { eq: RUN_CORRELATION } } } })
      .expect(403);

    const res = await e2e.graphql(
      noPermissionToken,
      'query ($query: QueryStatementInput) { auditingGetDataChanges(query: $query) { id } }',
      { query: { where: { correlationId: { eq: RUN_CORRELATION } } } },
    );
    expect(res.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    expect(res.body.data).toBeNull();
  });

  it('shows a system record to a reader with the permission', async () => {
    const res = await e2e.graphql(
      readerToken,
      `query ($query: QueryStatementInput) {
        auditingGetDataChanges(query: $query) { id actorKind actorId tenantIds correlationId }
      }`,
      { query: { where: { correlationId: { eq: RUN_CORRELATION } } } },
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.auditingGetDataChanges).toEqual([
      {
        id: recordId,
        actorKind: 'SYSTEM',
        actorId: 'e2e.fixture',
        tenantIds: [],
        correlationId: RUN_CORRELATION,
      },
    ]);
  });
});
