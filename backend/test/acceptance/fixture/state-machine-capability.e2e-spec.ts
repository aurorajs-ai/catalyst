/**
 * E2E acceptance test — the configurable state machine, proven end to end on the fixture bounded
 * context (`blueprint/fixture/stateful-item`), per
 * `openspec/changes/add-configurable-state-machine/design.md` D9.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive it over GraphQL and REST
 * with `supertest`, like `custom-field-capability.e2e-spec.ts`: the only way to exercise the REAL
 * registration, the transition port, the roles pivot and the relation filter, rather than a unit
 * test over mocks. The boot registration of `FixtureStatefulItem` runs when the app initializes.
 *
 * Accounts and roles are seeded by raw SQL (an account holding role R, another holding role S),
 * like the custom-field suite seeds its account. The machine, its categories and its states are
 * permanent framework state written by the registration (like a migration): this suite never
 * deletes them. Everything else it creates (fixture items, history rows, accounts, roles, the
 * transition-role row it assigns) is removed in `afterAll`, keyed to this run's own ids — the dev
 * database is shared with other worktrees.
 *
 * Automatic transitions are requested by calling the handler directly, the way a consumer job
 * would: the API input carries no `isAutomatic`, so an API caller always runs a manual,
 * role-checked transition.
 */
import {
  FIXTURE_STATEFUL_ITEM_STATE_FIELD,
  FixtureStateMachineRegistration,
} from '@app/fixture/shared/index.js';
import { FixtureTransitionStatefulItemHandler } from '@app/fixture/stateful-item/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineRegistrar,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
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
import { inSystemContext } from '../request-context/system-context.fixture.js';

const ENTITY_TYPE = 'FixtureStatefulItem';
const RUN_KEY = randomUUID().slice(0, 8);
/** Second machine of the same entity type, registered by the two-machines scenario only. */
const SECOND_FIELD = 'reviewStateId';

const ROLE_R_ID = randomUUID(); // authorized on the manual ERROR -> READY edge
const ROLE_S_ID = randomUUID(); // authorized on nothing
const ACCOUNT_R_ID = randomUUID(); // holds role R
const ACCOUNT_S_ID = randomUUID(); // holds role S
const ITEM_IDS = {
  entry: randomUUID(),
  entryFilter: randomUUID(),
  toError: randomUUID(),
  manual: randomUUID(),
  noRole: randomUUID(),
  sent: randomUUID(),
  unreachable: randomUUID(),
  twoMachines: randomUUID(),
};

const STATE_PERMISSIONS = [
  'fixture.statefulItem.get',
  'fixture.statefulItem.create',
  'fixture.statefulItem.update',
  'automation.stateMachineState.get',
  'automation.stateMachineState.create',
  'automation.stateMachineState.update',
  'automation.stateMachineState.delete',
  'automation.stateMachineTransition.get',
  'automation.stateMachineTransition.update',
  'automation.stateMachineCategory.get',
  'automation.stateMachineHistory.get',
];

type Row = Record<string, unknown>;

describe('fixture — state machine capability end to end (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let tokenR: string;
  let tokenS: string;
  let machineId: string;
  let manualErrorToReadyId: string;
  let assignedPivot = false;

  const stateIds: Record<string, string> = {};

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  function graphql(token: string, query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });
  }

  const originalErrorOf = (body: {
    errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
  }) => body.errors?.[0]?.extensions?.originalError;

  const createItem = (token: string, id: string, code: string) =>
    graphql(
      token,
      `
        mutation ($payload: FixtureCreateStatefulItemInput!) {
          fixtureCreateStatefulItem(payload: $payload) {
            id
            stateId
          }
        }
      `,
      { payload: { id, code } },
    );

  const transitionItem = (token: string, id: string, toStateId: string) =>
    graphql(
      token,
      `
        mutation ($payload: FixtureTransitionStatefulItemInput!) {
          fixtureTransitionStatefulItem(payload: $payload) {
            id
            stateId
          }
        }
      `,
      { payload: { id, toStateId } },
    );

  /** A consumer job: an automatic transition, requested straight on the handler. */
  const automaticTransition = (id: string, toCode: string) =>
    inSystemContext(() =>
      moduleRef
        .get(FixtureTransitionStatefulItemHandler, { strict: false })
        .main({ id, toStateId: stateIds[toCode] }, {}, { isAutomatic: true }),
    );

  const itemState = async (id: string) =>
    (await rows(sql`SELECT state_id FROM fixture_stateful_item WHERE id = ${id}`))[0]?.state_id;

  const historyOf = (id: string) =>
    rows(
      sql`SELECT from_state_id, to_state_id, account_id, is_automatic, created_at
          FROM automation_state_machine_history WHERE item_id = ${id} ORDER BY row_id`,
    );

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-state-machine-keys-'));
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
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    for (const [roleId, name] of [
      [ROLE_R_ID, `e2e-sm-role-r-${RUN_KEY}`],
      [ROLE_S_ID, `e2e-sm-role-s-${RUN_KEY}`],
    ]) {
      await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
        VALUES (${roleId}, ${name}, false, NOW())`);
    }

    const dPermissions = JSON.stringify({ all: STATE_PERMISSIONS });
    for (const [accountId, roleId] of [
      [ACCOUNT_R_ID, ROLE_R_ID],
      [ACCOUNT_S_ID, ROLE_S_ID],
    ]) {
      await db.execute(sql`
        INSERT INTO iam_account
          (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (
          ${accountId}, 'USER', ${`e2e-sm-${accountId}@test.local`}, ${`e2e-sm-${accountId}`},
          true, ${randomUUID()}, ARRAY[]::varchar[], ${dPermissions}::jsonb,
          ARRAY[]::uuid[], NOW()
        )`);
      await db.execute(
        sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${roleId}, ${accountId})`,
      );
    }

    tokenR = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_R_ID })).token;
    tokenS = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_S_ID })).token;

    const machine = await rows(
      sql`SELECT id FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE}
        AND field = ${FIXTURE_STATEFUL_ITEM_STATE_FIELD}`,
    );
    machineId = machine[0].id as string;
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
  }, 120_000);

  afterAll(async () => {
    if (db) await deleteAccessTokenFixtures(db);
    const itemIds = Object.values(ITEM_IDS);
    const list = sql.join(
      itemIds.map((id) => sql`${id}`),
      sql`, `,
    );
    await db.execute(sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${list})`);
    await db.execute(sql`DELETE FROM fixture_stateful_item WHERE id IN (${list})`);
    const secondMachines = sql`SELECT id FROM automation_state_machine_machine
      WHERE entity_type = ${ENTITY_TYPE} AND field = ${SECOND_FIELD}`;
    await db.execute(
      sql`DELETE FROM automation_state_machine_history WHERE machine_id IN (${secondMachines})`,
    );
    await db.execute(sql`DELETE FROM automation_state_machine_transition_role
      WHERE state_machine_transition_id IN (
        SELECT id FROM automation_state_machine_transition WHERE machine_id IN (${secondMachines}))`);
    await db.execute(
      sql`DELETE FROM automation_state_machine_transition WHERE machine_id IN (${secondMachines})`,
    );
    await db.execute(
      sql`DELETE FROM automation_state_machine_state WHERE machine_id IN (${secondMachines})`,
    );
    await db.execute(
      sql`DELETE FROM automation_state_machine_category WHERE machine_id IN (${secondMachines})`,
    );
    await db.execute(
      sql`DELETE FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE} AND field = ${SECOND_FIELD}`,
    );
    if (assignedPivot) {
      await db.execute(sql`DELETE FROM automation_state_machine_transition_role
        WHERE state_machine_transition_id = ${manualErrorToReadyId} AND role_id = ${ROLE_R_ID}`);
    }
    await db.execute(
      sql`DELETE FROM iam_role_account WHERE account_id IN (${ACCOUNT_R_ID}, ${ACCOUNT_S_ID})`,
    );
    await db.execute(sql`DELETE FROM iam_account WHERE id IN (${ACCOUNT_R_ID}, ${ACCOUNT_S_ID})`);
    await db.execute(sql`DELETE FROM iam_role WHERE id IN (${ROLE_R_ID}, ${ROLE_S_ID})`);
    await app.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  describe('registration', () => {
    it('holds exactly the categories the consumer declared', async () => {
      const categories = await rows(
        sql`SELECT code FROM automation_state_machine_category WHERE machine_id = ${machineId}`,
      );

      expect(categories.map((c) => c.code as string).sort((a, b) => a.localeCompare(b))).toEqual(
        ['ARCHIVED', 'ENTRY', 'ERROR', 'READY', 'SENT', 'WAITING'].sort((a, b) =>
          a.localeCompare(b),
        ),
      );
    });

    it('flags exactly one initial state and marks the declared minimum states', async () => {
      const states = await rows(
        sql`SELECT code, is_initial, is_minimum FROM automation_state_machine_state
            WHERE machine_id = ${machineId}`,
      );

      expect(states.filter((s) => s.is_initial).map((s) => s.code)).toEqual(['RECEIVED']);
      expect(
        states
          .filter((s) => s.is_minimum)
          .map((s) => s.code as string)
          .sort((a, b) => a.localeCompare(b)),
      ).toEqual(
        ['ARCHIVED', 'ERROR', 'READY', 'RECEIVED', 'SENT'].sort((a, b) => a.localeCompare(b)),
      );
    });

    it('re-registering on a later boot creates nothing and overwrites no client edit', async () => {
      const counts = async () =>
        (
          await rows(sql`SELECT
            (SELECT count(*) FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE}) AS machines,
            (SELECT count(*) FROM automation_state_machine_category WHERE machine_id = ${machineId}) AS categories,
            (SELECT count(*) FROM automation_state_machine_state WHERE machine_id = ${machineId}) AS states,
            (SELECT count(*) FROM automation_state_machine_transition WHERE machine_id = ${machineId}) AS transitions`)
        )[0];
      const before = await counts();

      // A client rename of a minimum state, through the real API, must survive the re-registration.
      const rename = await graphql(
        tokenR,
        `
          mutation ($payload: AutomationUpdateStateMachineStateByIdInput!) {
            automationUpdateStateMachineStateById(payload: $payload) {
              id
              nameI18n
            }
          }
        `,
        { payload: { id: stateIds.ARCHIVED, nameI18n: { es: `Renamed ${RUN_KEY}` } } },
      );
      expect(rename.body.errors).toBeUndefined();

      try {
        await moduleRef
          .get(FixtureStateMachineRegistration, { strict: false })
          .onApplicationBootstrap();

        expect(await counts()).toEqual(before);
        expect(
          (
            await rows(
              sql`SELECT name_i18n FROM automation_state_machine_state WHERE id = ${stateIds.ARCHIVED}`,
            )
          )[0].name_i18n,
        ).toEqual({ es: `Renamed ${RUN_KEY}` });
      } finally {
        await graphql(
          tokenR,
          `
            mutation ($payload: AutomationUpdateStateMachineStateByIdInput!) {
              automationUpdateStateMachineStateById(payload: $payload) {
                id
              }
            }
          `,
          { payload: { id: stateIds.ARCHIVED, nameI18n: { es: 'Archivado', en: 'Archived' } } },
        );
      }
    });
  });

  describe('configuration guards through the API', () => {
    it('rejects deleting a minimum state with a translated error and keeps the row', async () => {
      const res = await graphql(
        tokenR,
        `
          mutation ($id: ID!) {
            automationDeleteStateMachineStateById(id: $id) {
              id
            }
          }
        `,
        { id: stateIds.ERROR },
      );

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineMinimumNotDeletable',
      });
      expect(
        await rows(sql`SELECT 1 FROM automation_state_machine_state WHERE id = ${stateIds.ERROR}`),
      ).toHaveLength(1);
    });
  });

  describe('entry', () => {
    it('creates an item at the initial state and records the entry in the history', async () => {
      const res = await createItem(tokenR, ITEM_IDS.entry, `entry-${RUN_KEY}`);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.fixtureCreateStatefulItem.stateId).toBe(stateIds.RECEIVED);

      const history = await historyOf(ITEM_IDS.entry);
      expect(history).toHaveLength(1);
      expect(history[0]).toMatchObject({
        from_state_id: null,
        to_state_id: stateIds.RECEIVED,
        account_id: ACCOUNT_R_ID,
        is_automatic: false,
      });
      expect(history[0].created_at).not.toBeNull();
    });
  });

  describe('generic writes cannot move the state', () => {
    it('rejects a create carrying stateId with a 400', async () => {
      await request(app.getHttpServer())
        .post('/fixture/stateful-item/create')
        .set('Authorization', `Bearer ${tokenR}`)
        .send({ id: randomUUID(), code: `bad-${RUN_KEY}`, stateId: stateIds.READY })
        .expect(400);
    });

    it('rejects an update carrying stateId with a 400 and keeps the stored state', async () => {
      await request(app.getHttpServer())
        .put('/fixture/stateful-item/update')
        .set('Authorization', `Bearer ${tokenR}`)
        .send({ id: ITEM_IDS.entry, stateId: stateIds.READY })
        .expect(400);

      expect(await itemState(ITEM_IDS.entry)).toBe(stateIds.RECEIVED);
    });
  });

  describe('automatic transitions', () => {
    it('runs ignoring roles and records no account', async () => {
      await createItem(tokenR, ITEM_IDS.toError, `to-error-${RUN_KEY}`);

      await automaticTransition(ITEM_IDS.toError, 'READY');

      expect(await itemState(ITEM_IDS.toError)).toBe(stateIds.READY);
      const history = await historyOf(ITEM_IDS.toError);
      expect(history.at(-1)).toMatchObject({
        from_state_id: stateIds.RECEIVED,
        to_state_id: stateIds.READY,
        account_id: null,
        is_automatic: true,
      });
    });
  });

  describe('category filter through the query DSL', () => {
    it('returns only the items whose state is in the category, with a matching count', async () => {
      await createItem(tokenR, ITEM_IDS.entryFilter, `entry-filter-${RUN_KEY}`);
      await automaticTransition(ITEM_IDS.toError, 'ERROR');

      const paginate = (code: string) =>
        graphql(
          tokenR,
          `
            query ($query: QueryStatementInput) {
              fixturePaginateStatefulItems(query: $query) {
                total
                count
                rows
              }
            }
          `,
          {
            query: {
              where: {
                id: { in: [ITEM_IDS.toError, ITEM_IDS.entryFilter] },
                state: { category: { code: { eq: code } } },
              },
            },
          },
        );

      const errorRes = await paginate('ERROR');
      expect(errorRes.body.errors).toBeUndefined();
      const errorPage = errorRes.body.data.fixturePaginateStatefulItems;
      expect(errorPage.rows.map((r: Row) => r.id)).toEqual([ITEM_IDS.toError]);
      expect(errorPage.count).toBe(1);

      const entryRes = await paginate('ENTRY');
      const entryPage = entryRes.body.data.fixturePaginateStatefulItems;
      expect(entryPage.rows.map((r: Row) => r.id)).toEqual([ITEM_IDS.entryFilter]);
      expect(entryPage.count).toBe(1);
    });
  });

  describe('manual transitions', () => {
    beforeAll(async () => {
      // The seeded manual edge ships with no roles (fail-closed): an administrator assigns role R.
      const res = await graphql(
        tokenR,
        `
          mutation ($payload: AutomationUpdateStateMachineTransitionByIdInput!) {
            automationUpdateStateMachineTransitionById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: manualErrorToReadyId, roleIds: [ROLE_R_ID] } },
      );
      expect(res.body.errors).toBeUndefined();
      assignedPivot = true;

      await createItem(tokenR, ITEM_IDS.manual, `manual-${RUN_KEY}`);
      await automaticTransition(ITEM_IDS.manual, 'READY');
      await automaticTransition(ITEM_IDS.manual, 'ERROR');
    });

    it('is rejected for an account holding none of the roles, and changes nothing', async () => {
      const historyBefore = await historyOf(ITEM_IDS.manual);

      const res = await transitionItem(tokenS, ITEM_IDS.manual, stateIds.READY);

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.stateMachineTransitionForbidden',
      });
      expect(await itemState(ITEM_IDS.manual)).toBe(stateIds.ERROR);
      expect(await historyOf(ITEM_IDS.manual)).toHaveLength(historyBefore.length);
    });

    it('is accepted for an account holding an authorized role and records that account', async () => {
      const res = await transitionItem(tokenR, ITEM_IDS.manual, stateIds.READY);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.fixtureTransitionStatefulItem.stateId).toBe(stateIds.READY);
      expect((await historyOf(ITEM_IDS.manual)).at(-1)).toMatchObject({
        from_state_id: stateIds.ERROR,
        to_state_id: stateIds.READY,
        account_id: ACCOUNT_R_ID,
        is_automatic: false,
      });
    });

    it('with no roles on the edge is rejected for everyone', async () => {
      await createItem(tokenR, ITEM_IDS.noRole, `no-role-${RUN_KEY}`);
      await automaticTransition(ITEM_IDS.noRole, 'READY');
      await automaticTransition(ITEM_IDS.noRole, 'SENT');

      // SENT -> ARCHIVED is manual and ships with no roles.
      const res = await transitionItem(tokenR, ITEM_IDS.noRole, stateIds.ARCHIVED);

      expect(originalErrorOf(res.body)).toMatchObject({
        translation: 'automation.error.stateMachineTransitionForbidden',
      });
      expect(await itemState(ITEM_IDS.noRole)).toBe(stateIds.SENT);
    });
  });

  describe('a stale request', () => {
    it('is rejected when the edge from the stored state does not exist', async () => {
      await createItem(tokenR, ITEM_IDS.sent, `sent-${RUN_KEY}`);
      await automaticTransition(ITEM_IDS.sent, 'READY');
      await automaticTransition(ITEM_IDS.sent, 'SENT');

      // A queued automatic retry for ERROR -> READY: the stored state is SENT, and there is no
      // automatic SENT -> READY edge.
      await expect(automaticTransition(ITEM_IDS.sent, 'READY')).rejects.toMatchObject({
        response: { translation: 'automation.error.stateMachineAutomaticTransitionNotFound' },
      });
      expect(await itemState(ITEM_IDS.sent)).toBe(stateIds.SENT);
    });
  });

  describe('a reserved state', () => {
    it('is unreachable in both modes but stays in the configuration', async () => {
      await createItem(tokenR, ITEM_IDS.unreachable, `unreachable-${RUN_KEY}`);

      const manual = await transitionItem(tokenR, ITEM_IDS.unreachable, stateIds.PENDING_APPROVAL);
      expect(originalErrorOf(manual.body)).toMatchObject({
        translation: 'automation.error.stateMachineManualTransitionNotFound',
      });
      await expect(
        automaticTransition(ITEM_IDS.unreachable, 'PENDING_APPROVAL'),
      ).rejects.toMatchObject({
        response: { translation: 'automation.error.stateMachineAutomaticTransitionNotFound' },
      });

      expect(await itemState(ITEM_IDS.unreachable)).toBe(stateIds.RECEIVED);
      expect(
        await rows(
          sql`SELECT 1 FROM automation_state_machine_state WHERE id = ${stateIds.PENDING_APPROVAL}`,
        ),
      ).toHaveLength(1);
    });
  });

  describe('two machines on the same entity type, one per field', () => {
    it('records a transition in the machine of its field and leaves the other machine untouched', async () => {
      const registrar = moduleRef.get<IAutomationStateMachineRegistrar>(
        AUTOMATION_STATE_MACHINE_REGISTRAR,
        { strict: false },
      );
      const transitioner = moduleRef.get<IAutomationStateMachineTransitioner>(
        AUTOMATION_STATE_MACHINE_TRANSITIONER,
        { strict: false },
      );

      await inSystemContext(() =>
        registrar.register({
          entityType: ENTITY_TYPE,
          field: SECOND_FIELD,
          label: 'Review',
          categories: [{ code: 'REVIEW', label: 'Review' }],
          minimumStates: [
            {
              code: 'PENDING',
              nameI18n: { es: 'Pendiente', en: 'Pending' },
              categoryCode: 'REVIEW',
              isInitial: true,
            },
          ],
          initialConfiguration: {
            states: [
              {
                code: 'APPROVED',
                nameI18n: { es: 'Aprobado', en: 'Approved' },
                categoryCode: 'REVIEW',
              },
            ],
            transitions: [{ fromCode: 'PENDING', toCode: 'APPROVED', isAutomatic: true }],
          },
        }),
      );

      const machines = await rows(
        sql`SELECT id, field FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE}`,
      );
      expect(machines.map((machine) => machine.field).sort()).toEqual(
        [FIXTURE_STATEFUL_ITEM_STATE_FIELD, SECOND_FIELD].sort(),
      );
      const secondMachineId = machines.find((machine) => machine.field === SECOND_FIELD)!
        .id as string;

      await createItem(tokenR, ITEM_IDS.twoMachines, `two-machines-${RUN_KEY}`);
      const mainHistoryOf = async () =>
        rows(
          sql`SELECT id FROM automation_state_machine_history
              WHERE item_id = ${ITEM_IDS.twoMachines} AND machine_id = ${machineId}`,
        );
      const mainHistoryBefore = await mainHistoryOf();
      const storedStateBefore = await itemState(ITEM_IDS.twoMachines);

      const entered = await inSystemContext(() =>
        transitioner.enter(ENTITY_TYPE, SECOND_FIELD, ITEM_IDS.twoMachines, null, {}),
      );
      const approved = (
        await rows(
          sql`SELECT id FROM automation_state_machine_state
              WHERE machine_id = ${secondMachineId} AND code = 'APPROVED'`,
        )
      )[0].id as string;
      await inSystemContext(() =>
        transitioner.transition(
          ENTITY_TYPE,
          SECOND_FIELD,
          ITEM_IDS.twoMachines,
          entered.id,
          approved,
          true,
          null,
          {},
        ),
      );

      const secondHistory = await rows(
        sql`SELECT to_state_id FROM automation_state_machine_history
            WHERE item_id = ${ITEM_IDS.twoMachines} AND machine_id = ${secondMachineId}
            ORDER BY row_id`,
      );
      expect(secondHistory.map((row) => row.to_state_id)).toEqual([entered.id, approved]);
      // The machine of `stateId` gained no history row and the item's own state column did not move.
      expect(await mainHistoryOf()).toHaveLength(mainHistoryBefore.length);
      expect(await itemState(ITEM_IDS.twoMachines)).toBe(storedStateBefore);
    });
  });
});
