/**
 * E2E — the http-communication log is read-only, permission-gated and free of future-piece columns
 * (change `add-http-communication-monitoring`, task 3.3).
 *
 * Boots the real `AppModule` and proves: no create, insert, update, upsert or delete operation
 * exists, in GraphQL or in REST; an account without `auditing.httpCommunication.get` is refused; a
 * reader with it sees a record written by a system actor with no tenant; the table holds none of the
 * columns reserved for later integrator pieces.
 *
 * FIXTURE ISOLATION. The accounts and the record are owned by the suite and removed in `afterAll`.
 */
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import {
  bootAuditingApp,
  insertAccount,
  insertHttpCommunication,
  type AuditingE2eApp,
} from './auditing-e2e.fixture.js';

const RUN_CORRELATION = `e2e-http-read-only-${randomUUID()}`;
const READER_ID = randomUUID();
const NO_PERMISSION_ID = randomUUID();
const WRITER_ID = randomUUID();

const WRITE_PERMISSIONS = [
  'auditing.httpCommunication.create',
  'auditing.httpCommunication.update',
  'auditing.httpCommunication.upsert',
  'auditing.httpCommunication.delete',
];

describe('auditing http-communication — read-only API (e2e)', () => {
  let e2e: AuditingE2eApp;
  let readerToken: string;
  let noPermissionToken: string;
  let writerToken: string;
  let recordId: string;

  beforeAll(async () => {
    e2e = await bootAuditingApp();
    await insertAccount(e2e.db, READER_ID, 'http-reader', ['auditing.httpCommunication.get']);
    await insertAccount(e2e.db, NO_PERMISSION_ID, 'http-none', ['iam.role.get']);
    await insertAccount(e2e.db, WRITER_ID, 'http-writer', [
      'auditing.httpCommunication.get',
      ...WRITE_PERMISSIONS,
    ]);
    recordId = await insertHttpCommunication(e2e.db, { correlationId: RUN_CORRELATION });
    readerToken = await e2e.tokenFor(READER_ID);
    noPermissionToken = await e2e.tokenFor(NO_PERMISSION_ID);
    writerToken = await e2e.tokenFor(WRITER_ID);
  }, 60_000);

  afterAll(async () => {
    if (!e2e) return;
    try {
      await e2e.db.execute(
        sql`DELETE FROM auditing_http_communication WHERE correlation_id = ${RUN_CORRELATION}`,
      );
      await e2e.db.execute(
        sql`DELETE FROM iam_account WHERE id IN (${READER_ID}, ${NO_PERMISSION_ID}, ${WRITER_ID})`,
      );
    } finally {
      await e2e.close();
    }
  }, 30_000);

  const WRITE_MUTATIONS = [
    'auditingCreateHttpCommunication',
    'auditingCreateHttpCommunications',
    'auditingInsertHttpCommunication',
    'auditingUpdateHttpCommunicationById',
    'auditingUpdateHttpCommunications',
    'auditingUpsertHttpCommunication',
    'auditingDeleteHttpCommunicationById',
    'auditingDeleteHttpCommunications',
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
    ['post', '/auditing/http-communication/create'],
    ['post', '/auditing/http-communications/create'],
    ['put', '/auditing/http-communication/update'],
    ['put', '/auditing/http-communications/update'],
    ['put', '/auditing/http-communication/upsert'],
    ['delete', `/auditing/http-communication/delete/${randomUUID()}`],
    ['delete', '/auditing/http-communications/delete'],
  ] as const)('REST has no %s %s route', async (method, path) => {
    await request(e2e.app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${writerToken}`)
      .expect(404);
  });

  it('refuses a read without auditing.httpCommunication.get (403)', async () => {
    await request(e2e.app.getHttpServer())
      .post('/auditing/http-communications/get')
      .set('Authorization', `Bearer ${noPermissionToken}`)
      .send({ query: { where: { correlationId: { eq: RUN_CORRELATION } } } })
      .expect(403);

    const res = await e2e.graphql(
      noPermissionToken,
      'query ($query: QueryStatementInput) { auditingGetHttpCommunications(query: $query) { id } }',
      { query: { where: { correlationId: { eq: RUN_CORRELATION } } } },
    );
    expect(res.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    expect(res.body.data).toBeNull();
  });

  it('shows a system record to a reader with the permission', async () => {
    const res = await e2e.graphql(
      readerToken,
      `query ($query: QueryStatementInput) {
        auditingGetHttpCommunications(query: $query) { id actorKind actorId tenantIds correlationId }
      }`,
      { query: { where: { correlationId: { eq: RUN_CORRELATION } } } },
    );

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.auditingGetHttpCommunications).toEqual([
      {
        id: recordId,
        actorKind: 'SYSTEM',
        actorId: 'e2e.fixture',
        tenantIds: [],
        correlationId: RUN_CORRELATION,
      },
    ]);
  });

  it('holds no column reserved for reprocessing, retries, tags or a systems catalog', async () => {
    const res = await e2e.db.execute<{ column_name: string }>(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'auditing_http_communication'
    `);
    const columns = res.rows.map((row) => row.column_name);

    expect(columns).toEqual(
      expect.arrayContaining(['system', 'business_key', 'started_at', 'created_at']),
    );
    for (const forbidden of [
      'is_reprocessing',
      'original_communication_id',
      'tags',
      'event',
      'updated_at',
      'deleted_at',
    ]) {
      expect(columns).not.toContain(forbidden);
    }
  });

  it('indexes the business key, (system, started_at) and created_at (purge)', async () => {
    const res = await e2e.db.execute<{ indexdef: string }>(sql`
      SELECT indexdef FROM pg_indexes WHERE tablename = 'auditing_http_communication'
    `);
    const defs = res.rows.map((row) => row.indexdef);

    expect(defs.some((d) => /\(business_key\)/.test(d))).toBe(true);
    expect(defs.some((d) => /\(system, started_at\)/.test(d))).toBe(true);
    expect(defs.some((d) => /\(created_at\)/.test(d))).toBe(true);
  });
});
