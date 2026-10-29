/**
 * E2E acceptance test — editing a finished production event through the GraphQL `updateById`
 * recomputes the event's duration and moves the lot (position) and campaign (header)
 * accumulators inside the same transaction, per
 * `openspec/changes/event-edit-cascade-recompute/design.md` D2 and task 3.5.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle, real guards) and call the mutation
 * over HTTP with a bearer minted for an account that holds the update permission. Rows are
 * seeded by raw SQL with this run's own ids and removed in `afterAll` (events, positions,
 * headers): the dev database is shared with other worktrees.
 *
 * The update must COMPLETE: it also proves the repository's pre-read inside `updateById` does not
 * wait on the row lock the handler holds (a hang would time the test out).
 */
import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import {
  INITIAL_WEIGHING_PROCESS_ID,
  PRIMARY_CONDITIONING_PROCESS_ID,
} from '@app/production-planning/shared/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf.
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

const UPDATE_PERMISSION = 'productionPlanning.productionOrderPositionEvent.update';

const ACCOUNT_ID = randomUUID();
const HEADER_ID = randomUUID();
const POSITION_ID = randomUUID();
const EVENT_ID = randomUUID();
const REJECTED_HEADER_ID = randomUUID();
const REJECTED_POSITION_ID = randomUUID();
const REJECTED_EVENT_ID = randomUUID();

const MUTATION = `mutation ($payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput!) {
  productionPlanningUpdateProductionOrderPositionEventById(payload: $payload) {
    id
    totalDuration
    processId
  }
}`;

type Row = Record<string, unknown>;

describe('production-planning — event edit cascade over GraphQL (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const totalsOf = async (table: string, id: string) =>
    (
      await rows(sql`SELECT total_duration AS "totalDuration", total_weight AS "totalWeight",
        total_processed_weight AS "totalProcessedWeight"
        FROM ${sql.identifier(table)} WHERE id = ${id}`)
    )[0];

  const eventOf = async (id: string) =>
    (
      await rows(sql`SELECT total_duration AS "totalDuration", process_id AS "processId",
        end_at AS "endAt" FROM production_planning_production_order_position_event WHERE id = ${id}`)
    )[0];

  async function seedLot(headerId: string, positionId: string, eventId: string) {
    // header and lot already include the event's 3600 s and 50000 g (initial weighing)
    await db.execute(sql`INSERT INTO production_planning_production_order_header
      (id, production_center_id, product_id, status, total_duration, total_weight, total_processed_weight, created_at)
      VALUES (${headerId}, ${randomUUID()}, ${randomUUID()}, 'IN_PROGRESS', 7200, 80000, 10000, NOW())`);
    await db.execute(sql`INSERT INTO production_planning_production_order_position
      (id, production_order_header_id, status, total_duration, total_weight, total_processed_weight, created_at)
      VALUES (${positionId}, ${headerId}, 'ON_HOLD', 7200, 80000, 10000, NOW())`);
    await db.execute(sql`INSERT INTO production_planning_production_order_position_event
      (id, production_order_position_id, status, process_id, start_at, end_at, total_duration, total_weight, created_at)
      VALUES (${eventId}, ${positionId}, 'DONE', ${INITIAL_WEIGHING_PROCESS_ID},
        '2026-07-12T10:00:00Z', '2026-07-12T11:00:00Z', 3600, 50000, NOW())`);
  }

  const updateEvent = (payload: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query: MUTATION, variables: { payload } });

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // Ephemeral RSA keypair — this suite's own, never the dev environment's `.keys/`.
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-event-edit-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (${ACCOUNT_ID}, 'USER', ${`e2e-event-edit-${ACCOUNT_ID}@test.local`},
        ${`e2e-event-edit-${ACCOUNT_ID}`}, true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[],
        ${JSON.stringify({ all: [UPDATE_PERMISSION] })}::jsonb, ARRAY[]::uuid[], NOW())
    `);
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    await seedLot(HEADER_ID, POSITION_ID, EVENT_ID);
    await seedLot(REJECTED_HEADER_ID, REJECTED_POSITION_ID, REJECTED_EVENT_ID);
  }, 120_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`DELETE FROM production_planning_production_order_position_event
        WHERE id IN (${EVENT_ID}, ${REJECTED_EVENT_ID})`);
      await db.execute(sql`DELETE FROM production_planning_production_order_position
        WHERE id IN (${POSITION_ID}, ${REJECTED_POSITION_ID})`);
      await db.execute(sql`DELETE FROM production_planning_production_order_header
        WHERE id IN (${HEADER_ID}, ${REJECTED_HEADER_ID})`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('recomputes the duration and moves duration and weight between buckets on lot and campaign', async () => {
    const res = await updateEvent({
      id: EVENT_ID,
      endAt: '2026-07-12T11:10:00.000Z',
      processId: PRIMARY_CONDITIONING_PROCESS_ID,
    }).expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.productionPlanningUpdateProductionOrderPositionEventById).toMatchObject({
      id: EVENT_ID,
      totalDuration: 4200,
      processId: PRIMARY_CONDITIONING_PROCESS_ID,
    });

    expect(await eventOf(EVENT_ID)).toMatchObject({ totalDuration: 4200 });
    // +600 s; 50000 g leave `totalWeight` and enter `totalProcessedWeight`
    const expected = { totalDuration: 7800, totalWeight: 30000, totalProcessedWeight: 60000 };
    expect(await totalsOf('production_planning_production_order_position', POSITION_ID)).toEqual(
      expected,
    );
    expect(await totalsOf('production_planning_production_order_header', HEADER_ID)).toEqual(
      expected,
    );
  });

  it('answers 400 and leaves event, lot and campaign unchanged when endAt precedes startAt', async () => {
    const before = {
      event: await eventOf(REJECTED_EVENT_ID),
      position: await totalsOf(
        'production_planning_production_order_position',
        REJECTED_POSITION_ID,
      ),
      header: await totalsOf('production_planning_production_order_header', REJECTED_HEADER_ID),
    };

    const res = await updateEvent({
      id: REJECTED_EVENT_ID,
      endAt: '2026-07-12T09:00:00.000Z',
      processId: PRIMARY_CONDITIONING_PROCESS_ID,
    });

    expect(res.body.errors?.[0]?.extensions?.originalError?.statusCode).toBe(400);
    expect(await eventOf(REJECTED_EVENT_ID)).toEqual(before.event);
    expect(
      await totalsOf('production_planning_production_order_position', REJECTED_POSITION_ID),
    ).toEqual(before.position);
    expect(
      await totalsOf('production_planning_production_order_header', REJECTED_HEADER_ID),
    ).toEqual(before.header);
  });

  it('answers 400 and leaves both lots unchanged when the event is moved to another lot', async () => {
    // the cascade applies its deltas to the stored lot, so a move would corrupt both lots' totals
    const lotOf = async (id: string) =>
      (
        await rows(sql`SELECT production_order_position_id AS "positionId"
          FROM production_planning_production_order_position_event WHERE id = ${id}`)
      )[0];
    const before = {
      lot: await lotOf(REJECTED_EVENT_ID),
      source: await totalsOf('production_planning_production_order_position', REJECTED_POSITION_ID),
      target: await totalsOf('production_planning_production_order_position', POSITION_ID),
    };

    const res = await updateEvent({
      id: REJECTED_EVENT_ID,
      productionOrderPositionId: POSITION_ID,
    });

    // `createOnly` drops the key from the update input, so GraphQL rejects it before the handler
    expect(res.status).toBe(400);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(await lotOf(REJECTED_EVENT_ID)).toEqual(before.lot);
    expect(
      await totalsOf('production_planning_production_order_position', REJECTED_POSITION_ID),
    ).toEqual(before.source);
    expect(await totalsOf('production_planning_production_order_position', POSITION_ID)).toEqual(
      before.target,
    );
  });
});
