/**
 * E2E acceptance test — the `resolve` operation of `fixture/stateful-item`, the server side of the
 * mobile reference process (`openspec/changes/archive/2026-12-16-add-mobile-application-base`, design.md D8): one call
 * stores a private photo, moves the item from `ERROR` to `READY` through the state machine port and
 * saves the quantity and the photo reference, all or nothing.
 *
 * Strategy: boot the full `AppModule` (real database, real storage provider, real state machine)
 * and drive GraphQL (real multipart, through `graphqlUploadExpress` as `main.ts` wires it) and REST
 * (multipart) with `supertest`. The private storage root is a temporary directory of this run, so
 * the photos never touch a shared folder; a spec can then list that directory to prove that a
 * rejected request leaves no file behind.
 *
 * Accounts, roles and items are created by raw SQL or the API and removed in `afterAll`, keyed to
 * this run's own ids: the manual `ERROR` to `READY` edge ships with no roles, so the suite adds its
 * own role to the pivot (additively) and removes only that row.
 */
import {
  FixtureResolveStatefulItemHandler,
  FixtureTransitionStatefulItemHandler,
} from '@app/fixture/stateful-item/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';
import { inSystemContext } from '../request-context/system-context.fixture.js';
import {
  captureUncaughtExceptions,
  PacedUpload,
} from '../storage-account/storage-account-paced-upload.fixture.js';

const ENTITY_TYPE = 'FixtureStatefulItem';
const STATE_FIELD = 'stateId';
const RUN_KEY = randomUUID().slice(0, 8);

const ROLE_OPERATOR_ID = randomUUID(); // authorized on the manual ERROR -> READY edge
const ROLE_OTHER_ID = randomUUID(); // authorized on nothing
const ACCOUNT_OPERATOR_ID = randomUUID();
const ACCOUNT_OTHER_ID = randomUUID();
const ITEM_IDS = {
  graphql: randomUUID(),
  rest: randomUUID(),
  forbidden: randomUUID(),
  badFile: randomUUID(),
  badQuantity: randomUUID(),
  neverResolved: randomUUID(),
  concurrent: randomUUID(),
};

// What an operator needs: the list (get), the resolution (update), and reading the states by code
// through the `automation` query. `create` is only for this suite to seed its items.
const PERMISSIONS = [
  'fixture.statefulItem.get',
  'fixture.statefulItem.create',
  'fixture.statefulItem.update',
  'automation.stateMachineState.get',
];

const JPEG = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]),
  Buffer.from(`photo-${RUN_KEY}`),
]);

type Row = Record<string, unknown>;
interface GraphqlBody {
  data?: Record<string, any>;
  errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
}

const RESOLVE_MUTATION = `
  mutation ($payload: FixtureResolveStatefulItemInput!) {
    fixtureResolveStatefulItem(payload: $payload) {
      id
      stateId
      quantity
      photo
    }
  }
`;

describe('fixture — resolve a stateful item end to end (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let privateRoot: string;
  let tokenOperator: string;
  let tokenOther: string;
  let manualErrorToReadyId: string;
  const stateIds: Record<string, string> = {};

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const graphql = (token: string, query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  /** GraphQL multipart request spec: `operations`, `map` and the file part. */
  const graphqlResolve = (
    token: string,
    payload: { id: string; quantity: number },
    file: { bytes: Buffer; filename: string; contentType: string },
  ) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Apollo-Require-Preflight', 'true')
      .field(
        'operations',
        JSON.stringify({
          query: RESOLVE_MUTATION,
          variables: { payload: { ...payload, photo: null } },
        }),
      )
      .field('map', JSON.stringify({ '0': ['variables.payload.photo'] }))
      .attach('0', file.bytes, { filename: file.filename, contentType: file.contentType });

  const restResolve = (
    token: string,
    id: string,
    quantity: string,
    file: { bytes: Buffer; filename: string; contentType: string },
  ) =>
    request(app.getHttpServer())
      .post('/fixture/stateful-item/resolve')
      .set('Authorization', `Bearer ${token}`)
      .field('id', id)
      .field('quantity', quantity)
      .attach('photo', file.bytes, { filename: file.filename, contentType: file.contentType });

  const originalErrorOf = (body: GraphqlBody) => body.errors?.[0]?.extensions?.originalError;

  const jpegFile = { bytes: JPEG, filename: 'camera.jpg', contentType: 'image/jpeg' };

  /** The pivot may be replaced by another suite that edits the same edge: make sure ours is there. */
  const ensureOperatorRoleOnEdge = () =>
    db.execute(sql`INSERT INTO automation_state_machine_transition_role
      (state_machine_transition_id, role_id) VALUES (${manualErrorToReadyId}, ${ROLE_OPERATOR_ID})
      ON CONFLICT DO NOTHING`);

  /** An item in `ERROR`: created through the API, then moved by the automatic edges of the machine. */
  const createItemInError = async (id: string) => {
    const created = await graphql(
      tokenOperator,
      `
        mutation ($payload: FixtureCreateStatefulItemInput!) {
          fixtureCreateStatefulItem(payload: $payload) {
            id
          }
        }
      `,
      { payload: { id, code: `resolve-${RUN_KEY}` } },
    );
    expect(created.body.errors).toBeUndefined();

    const transition = moduleRef.get(FixtureTransitionStatefulItemHandler, { strict: false });
    await inSystemContext(() =>
      transition.main({ id, toStateId: stateIds.READY }, {}, { isAutomatic: true }),
    );
    await inSystemContext(() =>
      transition.main({ id, toStateId: stateIds.ERROR }, {}, { isAutomatic: true }),
    );
  };

  const itemRow = async (id: string) =>
    (
      await rows(sql`SELECT state_id, quantity, photo FROM fixture_stateful_item WHERE id = ${id}`)
    )[0];

  const historyCount = async (id: string) =>
    Number(
      (
        await rows(
          sql`SELECT count(*) AS total FROM automation_state_machine_history WHERE item_id = ${id}`,
        )
      )[0].total,
    );

  const storedFiles = (itemId: string): string[] => {
    const directory = join(privateRoot, 'fixture', 'stateful-item', itemId);
    return existsSync(directory) ? readdirSync(directory) : [];
  };

  const expectSigned = (url: unknown) => {
    expect(typeof url).toBe('string');
    expect(url as string).toMatch(/[?&]exp=\d+/);
    expect(url as string).toMatch(/[?&]sig=[^&]+/);
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // An isolated private storage root: nothing of this suite lands in a shared folder.
    privateRoot = mkdtempSync(join(tmpdir(), 'aurora-e2e-resolve-private-'));
    process.env.STORAGE_ACCOUNT_PRIVATE_PATH = privateRoot;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-resolve-keys-'));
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

    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();

    // `main.ts` registers this middleware; the Nest testing application does not.
    const { default: graphqlUploadExpress } =
      await import('graphql-upload/graphqlUploadExpress.mjs');
    app.use('/graphql', graphqlUploadExpress({ maxFileSize: 50_000_000, maxFiles: 5 }));
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    for (const [roleId, name] of [
      [ROLE_OPERATOR_ID, `e2e-resolve-operator-${RUN_KEY}`],
      [ROLE_OTHER_ID, `e2e-resolve-other-${RUN_KEY}`],
    ]) {
      await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
        VALUES (${roleId}, ${name}, false, NOW())`);
    }

    const dPermissions = JSON.stringify({ all: PERMISSIONS });
    for (const [accountId, roleId] of [
      [ACCOUNT_OPERATOR_ID, ROLE_OPERATOR_ID],
      [ACCOUNT_OTHER_ID, ROLE_OTHER_ID],
    ]) {
      await db.execute(sql`
        INSERT INTO iam_account
          (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (
          ${accountId}, 'USER', ${`e2e-resolve-${accountId}@test.local`}, ${`e2e-resolve-${accountId}`},
          true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
          ARRAY[]::uuid[], NOW()
        )`);
      await db.execute(
        sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${roleId}, ${accountId})`,
      );
    }

    tokenOperator = (
      await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_OPERATOR_ID })
    ).token;
    tokenOther = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_OTHER_ID }))
      .token;

    const machine = await rows(
      sql`SELECT id FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE}
        AND field = ${STATE_FIELD}`,
    );
    const machineId = machine[0].id as string;
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${machineId}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }
    manualErrorToReadyId = (
      await rows(sql`SELECT id FROM automation_state_machine_transition
        WHERE machine_id = ${machineId} AND from_state_id = ${stateIds.ERROR}
          AND to_state_id = ${stateIds.READY} AND is_automatic = false`)
    )[0].id as string;

    await ensureOperatorRoleOnEdge();
    for (const id of [
      ITEM_IDS.graphql,
      ITEM_IDS.rest,
      ITEM_IDS.forbidden,
      ITEM_IDS.badFile,
      ITEM_IDS.badQuantity,
      ITEM_IDS.concurrent,
    ]) {
      await createItemInError(id);
    }
  }, 120_000);

  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const list = sql.join(
      Object.values(ITEM_IDS).map((id) => sql`${id}`),
      sql`, `,
    );
    await db.execute(sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${list})`);
    await db.execute(sql`DELETE FROM fixture_stateful_item WHERE id IN (${list})`);
    await db.execute(sql`DELETE FROM automation_state_machine_transition_role
      WHERE state_machine_transition_id = ${manualErrorToReadyId} AND role_id = ${ROLE_OPERATOR_ID}`);
    await db.execute(
      sql`DELETE FROM iam_role_account WHERE account_id IN (${ACCOUNT_OPERATOR_ID}, ${ACCOUNT_OTHER_ID})`,
    );
    await db.execute(
      sql`DELETE FROM iam_account WHERE id IN (${ACCOUNT_OPERATOR_ID}, ${ACCOUNT_OTHER_ID})`,
    );
    await db.execute(sql`DELETE FROM iam_role WHERE id IN (${ROLE_OPERATOR_ID}, ${ROLE_OTHER_ID})`);
    await app.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
    rmSync(privateRoot, { recursive: true, force: true });
  });

  it('GraphQL: resolves the item, keeps quantity and a private photo, and answers with a signed url', async () => {
    await ensureOperatorRoleOnEdge();
    const historyBefore = await historyCount(ITEM_IDS.graphql);

    const res = await graphqlResolve(
      tokenOperator,
      { id: ITEM_IDS.graphql, quantity: 3 },
      jpegFile,
    );

    expect(res.body.errors).toBeUndefined();
    const resolved = res.body.data.fixtureResolveStatefulItem;
    expect(resolved).toMatchObject({ id: ITEM_IDS.graphql, stateId: stateIds.READY, quantity: 3 });
    expect(resolved.photo).toMatchObject({ visibility: 'private', mimetype: 'image/jpeg' });
    expectSigned(resolved.photo.url);

    // The row keeps the UNSIGNED reference: a signed url expires and is never stored.
    const row = await itemRow(ITEM_IDS.graphql);
    expect(row.state_id).toBe(stateIds.READY);
    expect(row.quantity).toBe(3);
    const stored = row.photo as { url: string; filename: string };
    expect(stored.url).not.toMatch(/sig=/);
    expect(stored.filename.endsWith('.jpg')).toBe(true);

    // The history row says who moved it, by a manual edge, and exists once.
    expect(await historyCount(ITEM_IDS.graphql)).toBe(historyBefore + 1);
    const last = (
      await rows(
        sql`SELECT from_state_id, to_state_id, account_id, is_automatic
            FROM automation_state_machine_history WHERE item_id = ${ITEM_IDS.graphql}
            ORDER BY row_id DESC LIMIT 1`,
      )
    )[0];
    expect(last).toMatchObject({
      from_state_id: stateIds.ERROR,
      to_state_id: stateIds.READY,
      account_id: ACCOUNT_OPERATOR_ID,
      is_automatic: false,
    });

    expect(storedFiles(ITEM_IDS.graphql)).toEqual([stored.filename]);
  });

  it('every read of the resolved item returns a signed url, never the stored reference', async () => {
    const byId = await graphql(
      tokenOperator,
      `
        query ($id: ID!) {
          fixtureFindStatefulItemById(id: $id) {
            photo
          }
        }
      `,
      { id: ITEM_IDS.graphql },
    );
    expectSigned(byId.body.data.fixtureFindStatefulItemById.photo.url);

    const where = { where: { id: { eq: ITEM_IDS.graphql } } };
    const paginate = await graphql(
      tokenOperator,
      `
        query ($query: QueryStatementInput) {
          fixturePaginateStatefulItems(query: $query) {
            rows
          }
        }
      `,
      { query: where },
    );
    expectSigned(paginate.body.data.fixturePaginateStatefulItems.rows[0].photo.url);
    // The mobile list pages by it (`rowId > last seen`): it must come in the rows
    expect(typeof paginate.body.data.fixturePaginateStatefulItems.rows[0].rowId).toBe('number');

    const list = await graphql(
      tokenOperator,
      `
        query ($query: QueryStatementInput) {
          fixtureGetStatefulItems(query: $query) {
            photo
          }
        }
      `,
      { query: where },
    );
    expectSigned(list.body.data.fixtureGetStatefulItems[0].photo.url);

    const find = await graphql(
      tokenOperator,
      `
        query ($query: QueryStatementInput) {
          fixtureFindStatefulItem(query: $query) {
            photo
          }
        }
      `,
      { query: where },
    );
    expectSigned(find.body.data.fixtureFindStatefulItem.photo.url);

    const restById = await request(app.getHttpServer())
      .post(`/fixture/stateful-item/find/${ITEM_IDS.graphql}`)
      .set('Authorization', `Bearer ${tokenOperator}`)
      .send({});
    expect(restById.status).toBe(200);
    expectSigned(restById.body.photo.url);

    const restPaginate = await request(app.getHttpServer())
      .post('/fixture/stateful-items/paginate')
      .set('Authorization', `Bearer ${tokenOperator}`)
      .send({ query: where });
    expect(restPaginate.status).toBe(200);
    expectSigned(restPaginate.body.rows[0].photo.url);

    // The generic update returns the whole item as well.
    const update = await graphql(
      tokenOperator,
      `
        mutation ($payload: FixtureUpdateStatefulItemByIdInput!) {
          fixtureUpdateStatefulItemById(payload: $payload) {
            photo
          }
        }
      `,
      { payload: { id: ITEM_IDS.graphql, code: `renamed-${RUN_KEY}` } },
    );
    expect(update.body.errors).toBeUndefined();
    expectSigned(update.body.data.fixtureUpdateStatefulItemById.photo.url);

    // And none of them touched what is stored.
    expect(((await itemRow(ITEM_IDS.graphql)).photo as { url: string }).url).not.toMatch(/sig=/);
  });

  it('the generic create and update cannot write quantity or photo', async () => {
    const res = await graphql(
      tokenOperator,
      `
        mutation ($payload: FixtureUpdateStatefulItemByIdInput!) {
          fixtureUpdateStatefulItemById(payload: $payload) {
            id
          }
        }
      `,
      { payload: { id: ITEM_IDS.graphql, quantity: 99 } },
    );

    expect(res.body.errors).toBeDefined();
    expect((await itemRow(ITEM_IDS.graphql)).quantity).toBe(3);
  });

  it('REST: resolves the item over multipart', async () => {
    await ensureOperatorRoleOnEdge();

    const res = await restResolve(tokenOperator, ITEM_IDS.rest, '5', {
      bytes: JPEG,
      filename: 'gallery.jpeg',
      contentType: 'image/jpeg',
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: ITEM_IDS.rest, stateId: stateIds.READY, quantity: 5 });
    expectSigned(res.body.photo.url);
    expect((await itemRow(ITEM_IDS.rest)).state_id).toBe(stateIds.READY);
    expect(storedFiles(ITEM_IDS.rest)).toHaveLength(1);
  });

  it('a state changed meanwhile is rejected and the item keeps its state, quantity and photo', async () => {
    await ensureOperatorRoleOnEdge();
    const before = await itemRow(ITEM_IDS.graphql);
    const historyBefore = await historyCount(ITEM_IDS.graphql);

    // The item is already READY: there is no READY -> READY edge.
    const res = await graphqlResolve(
      tokenOperator,
      { id: ITEM_IDS.graphql, quantity: 8 },
      jpegFile,
    );

    expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 400 });
    expect(await itemRow(ITEM_IDS.graphql)).toEqual(before);
    expect(await historyCount(ITEM_IDS.graphql)).toBe(historyBefore);
    // Only the photo of the first resolution is left: the second one was deleted.
    expect(storedFiles(ITEM_IDS.graphql)).toHaveLength(1);
  });

  it('two simultaneous resolves of one item: one wins, the other is rejected, and nothing of it is left', async () => {
    await ensureOperatorRoleOnEdge();
    const id = ITEM_IDS.concurrent;
    const historyBefore = await historyCount(id);
    const photoOf = (marker: string) => ({
      bytes: Buffer.concat([JPEG, Buffer.from(marker)]),
      filename: `${marker}.jpg`,
      contentType: 'image/jpeg',
    });

    // The test holds the row lock itself, so both requests are inside their transaction, waiting,
    // before either may go on: without the lock in the handler both would read ERROR and both pass.
    let releaseLock!: () => void;
    const lockHeld = new Promise<void>((resolveHeld) => {
      const hold = db.transaction(async (tx) => {
        await tx.execute(sql`SELECT id FROM fixture_stateful_item WHERE id = ${id} FOR UPDATE`);
        resolveHeld();
        await new Promise<void>((resolveRelease) => {
          releaseLock = resolveRelease;
        });
      });
      void hold;
    });
    await lockHeld;

    const first = graphqlResolve(tokenOperator, { id, quantity: 4 }, photoOf('first')).then(
      (res) => res,
    );
    const second = graphqlResolve(tokenOperator, { id, quantity: 9 }, photoOf('second')).then(
      (res) => res,
    );

    // Both uploaded their photo and wait on the lock held by the test.
    const deadline = Date.now() + 15_000;
    let waiting = 0;
    while (Date.now() < deadline) {
      waiting = Number(
        (
          await rows(sql`SELECT count(*) AS total FROM pg_stat_activity
            WHERE wait_event_type = 'Lock' AND query ILIKE '%fixture_stateful_item%'`)
        )[0].total,
      );
      if (waiting >= 2 && storedFiles(id).length === 2) break;
      await new Promise((resolveWait) => setTimeout(resolveWait, 50));
    }
    expect(waiting).toBeGreaterThanOrEqual(2);

    releaseLock();
    const results = await Promise.all([first, second]);

    const winners = results.filter((res) => !res.body.errors);
    const losers = results.filter((res) => res.body.errors);
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    expect(originalErrorOf(losers[0].body)).toMatchObject({ statusCode: 400 });

    const winnerQuantity = winners[0].body.data.fixtureResolveStatefulItem.quantity as number;
    const row = await itemRow(id);
    expect(row.state_id).toBe(stateIds.READY);
    expect(row.quantity).toBe(winnerQuantity);
    expect(await historyCount(id)).toBe(historyBefore + 1);

    // Only the winner's photo is left, and it is the one the row references.
    expect(storedFiles(id)).toEqual([(row.photo as { filename: string }).filename]);
  });

  it('a role not authorized for the transition is rejected, and nothing is stored or changed', async () => {
    await ensureOperatorRoleOnEdge();
    const historyBefore = await historyCount(ITEM_IDS.forbidden);

    const res = await graphqlResolve(tokenOther, { id: ITEM_IDS.forbidden, quantity: 2 }, jpegFile);

    expect(originalErrorOf(res.body)).toMatchObject({
      statusCode: 400,
      translation: 'automation.error.stateMachineTransitionForbidden',
    });
    const row = await itemRow(ITEM_IDS.forbidden);
    expect(row).toMatchObject({ state_id: stateIds.ERROR, quantity: null, photo: null });
    expect(await historyCount(ITEM_IDS.forbidden)).toBe(historyBefore);
    expect(storedFiles(ITEM_IDS.forbidden)).toEqual([]);
  });

  it('a file that is not an image is rejected by its bytes, whatever type the client declares', async () => {
    const res = await graphqlResolve(
      tokenOperator,
      { id: ITEM_IDS.badFile, quantity: 2 },
      {
        bytes: Buffer.from('<svg onload="x()"></svg>'),
        filename: 'x.jpg',
        contentType: 'image/jpeg',
      },
    );

    expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 400 });
    expect(await itemRow(ITEM_IDS.badFile)).toMatchObject({
      state_id: stateIds.ERROR,
      quantity: null,
      photo: null,
    });
    expect(storedFiles(ITEM_IDS.badFile)).toEqual([]);
  });

  it('REST: a file larger than 10 MB is rejected and nothing is stored', async () => {
    const tooLarge = Buffer.concat([JPEG, Buffer.alloc(10 * 1024 * 1024)]);

    const res = await restResolve(tokenOperator, ITEM_IDS.badFile, '2', {
      bytes: tooLarge,
      filename: 'big.jpg',
      contentType: 'image/jpeg',
    });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
    expect((await itemRow(ITEM_IDS.badFile)).state_id).toBe(stateIds.ERROR);
    expect(storedFiles(ITEM_IDS.badFile)).toEqual([]);
  });

  it('GraphQL: a file larger than 10 MB is rejected and nothing is stored', async () => {
    const tooLarge = Buffer.concat([JPEG, Buffer.alloc(10 * 1024 * 1024)]);

    const res = await graphqlResolve(
      tokenOperator,
      { id: ITEM_IDS.badFile, quantity: 2 },
      { bytes: tooLarge, filename: 'big.jpg', contentType: 'image/jpeg' },
    );

    expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 400 });
    expect((await itemRow(ITEM_IDS.badFile)).state_id).toBe(stateIds.ERROR);
    expect(storedFiles(ITEM_IDS.badFile)).toEqual([]);
  });

  it.each([0, -3])('a quantity of %i is rejected and nothing is stored', async (quantity) => {
    const res = await graphqlResolve(
      tokenOperator,
      { id: ITEM_IDS.badQuantity, quantity },
      jpegFile,
    );

    expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 400 });
    expect(await itemRow(ITEM_IDS.badQuantity)).toMatchObject({
      state_id: stateIds.ERROR,
      quantity: null,
      photo: null,
    });
    expect(storedFiles(ITEM_IDS.badQuantity)).toEqual([]);
  });

  it('GraphQL: a rejected quantity followed by a cut connection is not an uncaught exception', async () => {
    const uncaught = captureUncaughtExceptions();
    const resolve = vi.spyOn(
      moduleRef.get(FixtureResolveStatefulItemHandler, { strict: false }),
      'main',
    );

    try {
      const upload = new PacedUpload(
        app.getHttpServer() as unknown as Server,
        tokenOperator,
        {
          query: RESOLVE_MUTATION,
          variables: { payload: { id: ITEM_IDS.badQuantity, quantity: 0, photo: null } },
        },
        { '0': ['variables.payload.photo'] },
      );
      await upload.startFile('0', 'camera.jpg', 'image/jpeg', JPEG);
      await vi.waitFor(() => expect(resolve.mock.settledResults[0]?.type).toBe('rejected'));
      await upload.disconnect();

      expect(uncaught.errors).toEqual([]);
      expect(storedFiles(ITEM_IDS.badQuantity)).toEqual([]);
    } finally {
      uncaught.stop();
    }
  });

  it('REST: a fractional quantity is rejected and nothing is stored', async () => {
    const res = await restResolve(tokenOperator, ITEM_IDS.badQuantity, '1.5', jpegFile);

    expect(res.status).toBe(400);
    expect(storedFiles(ITEM_IDS.badQuantity)).toEqual([]);
  });

  it('an unknown item is rejected and the photo that was stored for it is deleted', async () => {
    await ensureOperatorRoleOnEdge();

    const res = await graphqlResolve(
      tokenOperator,
      { id: ITEM_IDS.neverResolved, quantity: 1 },
      jpegFile,
    );

    expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 404 });
    expect(storedFiles(ITEM_IDS.neverResolved)).toEqual([]);
  });

  it('the account needs fixture.statefulItem.update: without it the call is refused before anything runs', async () => {
    const noPermissionAccount = randomUUID();
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${noPermissionAccount}, 'USER', ${`e2e-resolve-${noPermissionAccount}@test.local`},
        ${`e2e-resolve-${noPermissionAccount}`}, true, ${randomUUID()}, ARRAY[]::varchar[],
        ${JSON.stringify({ all: ['fixture.statefulItem.get'] })}::jsonb, ARRAY[]::uuid[], NOW()
      )`);

    try {
      const token = (
        await createAccessTokenFixture(db, jwtSigner, { accountId: noPermissionAccount })
      ).token;
      const res = await graphqlResolve(token, { id: ITEM_IDS.badQuantity, quantity: 1 }, jpegFile);

      expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 403 });
      expect(storedFiles(ITEM_IDS.badQuantity)).toEqual([]);
    } finally {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${noPermissionAccount}`);
    }
  });
});
