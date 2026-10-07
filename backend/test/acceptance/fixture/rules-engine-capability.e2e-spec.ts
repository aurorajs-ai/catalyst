/**
 * E2E acceptance test — the configurable rules engine, proven end to end on the fixture bounded
 * context (`cliter/fixture/stateful-item`), per `openspec/changes/add-rules-engine/design.md` D13
 * and the specs `rules-engine` and `rules-engine-consumer`.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive it the way a consumer and
 * an administrator would: the evaluation through the `AUTOMATION_RULES_ENGINE_EVALUATOR` port, the
 * configuration (rules, conditions, actions, catalog labels, options) through GraphQL and REST
 * with `supertest`. The boot registration of `FixtureStatefulItem` runs when the app initializes.
 *
 * Two kinds of rows, two lifetimes:
 * - The catalog written by the fixture registration (entity, fields, action types, operators) is
 *   permanent framework state, like a migration: this suite never deletes it.
 * - Everything the suite creates is removed in `afterAll` (and swept again in `beforeAll`, so a run
 *   that died halfway leaves nothing behind): rules (named `e2e-re-*`), fixture items and their
 *   history, the `E2eRulesEngineProbe` entity with
 *   its catalog, the `STARTS_WITH` operator and the catalog rows that simulate a dropped code.
 *
 * The probe entity: some rules need an action that WRITES and then fails, a field that counts its
 * resolutions or a resolver that throws, and the fixture declares none of those. The suite registers
 * a second entity through the same registrar port a consumer uses; its actions write the `channel`
 * column of a fixture item through the run's savepoint.
 *
 * The dev database is shared: another worktree's active rules on `FixtureStatefulItem` would also
 * run against these items, so every assertion about rules reads only the rules this suite named.
 */
import {
  AutomationRulesEngineBuiltInOperatorsRegistration,
  AutomationRulesEngineRegistryService,
} from '@app/automation/shared/index.js';
import { FixtureRulesEngineRegistration } from '@app/fixture/shared/index.js';
import {
  FixtureFindStatefulItemByIdService,
  FixtureTransitionStatefulItemHandler,
  FixtureUpdateStatefulItemByIdService,
} from '@app/fixture/stateful-item/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION, type RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_EVALUATOR,
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineEvaluationResult,
  type AutomationRulesEngineRuleResult,
  type IAutomationRulesEngineEvaluator,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const ENTITY_TYPE = 'FixtureStatefulItem';
const PROBE_ENTITY_TYPE = 'E2eRulesEngineProbe';
const RUN_KEY = randomUUID().slice(0, 8);
const NAME_PREFIX = 'e2e-re-';
const RUN_PREFIX = `${NAME_PREFIX}${RUN_KEY}-`;

const ACCOUNT_ID = randomUUID();
const RECIPIENTS = ['1@contoso.com', '2@contoso.com'];

const PERMISSIONS = [
  'fixture.statefulItem.get',
  'fixture.statefulItem.create',
  'fixture.statefulItem.update',
  ...['rulesEngineRule', 'rulesEngineCondition', 'rulesEngineAction'].flatMap((module) =>
    ['get', 'create', 'update', 'delete'].map((action) => `automation.${module}.${action}`),
  ),
  'automation.rulesEngineField.get',
  'automation.rulesEngineField.update',
  'automation.rulesEngineEntity.get',
];

type Row = Record<string, unknown>;
type GraphqlBody = {
  data?: Record<string, any>;
  errors?: { extensions?: { code?: string; originalError?: Record<string, unknown> } }[];
};

/** The item the consumer hands to `evaluate`: what `FixtureRulesEngineRegistration` declares. */
interface FixtureItem {
  id: string;
  code: string;
  channel: string | null;
  stateId: string;
}

interface RuleSpec {
  name: string;
  priority: number;
  isActive?: boolean;
  entityType?: string;
  conditions?: { field: string; operator: string; value?: string }[];
  actions?: { type: string; parameters?: Record<string, unknown>; sort?: number }[];
}

/**
 * Counts how many times the probe's `COUNTED` resolver ran (to prove the almanac memoization) and
 * how many times its `COUNT_RUN` action executed (to prove actions are never cached).
 */
const probeCalls = { counted: 0, actionRuns: 0 };

describe('fixture — rules engine capability end to end (e2e)', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let evaluator: IAutomationRulesEngineEvaluator;
  let registrar: IAutomationRulesEngineRegistrar;
  let registry: AutomationRulesEngineRegistryService;
  let tmpKeysDir: string;
  let token: string;

  const stateIds: Record<string, string> = {};
  const itemIds: string[] = [];

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const count = async (query: ReturnType<typeof sql>): Promise<number> =>
    Number((await rows(query))[0].n);

  function graphql(query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });
  }

  const originalErrorOf = (body: GraphqlBody) => body.errors?.[0]?.extensions?.originalError;

  // ---- catalog lookups -------------------------------------------------------------------------

  const entityId = async (entityType: string): Promise<string> =>
    (
      await rows(
        sql`SELECT id FROM automation_rules_engine_entity WHERE entity_type = ${entityType}`,
      )
    )[0].id as string;

  const fieldId = async (entityType: string, code: string): Promise<string> =>
    (
      await rows(sql`SELECT f.id FROM automation_rules_engine_field f
        JOIN automation_rules_engine_entity e ON e.id = f.entity_id
        WHERE e.entity_type = ${entityType} AND f.code = ${code}`)
    )[0].id as string;

  const actionTypeId = async (entityType: string, code: string): Promise<string> =>
    (
      await rows(sql`SELECT t.id FROM automation_rules_engine_action_type t
        JOIN automation_rules_engine_entity e ON e.id = t.entity_id
        WHERE e.entity_type = ${entityType} AND t.code = ${code}`)
    )[0].id as string;

  const operatorId = async (code: string): Promise<string> =>
    (await rows(sql`SELECT id FROM automation_rules_engine_operator WHERE code = ${code}`))[0]
      .id as string;

  const catalogCodes = async (table: 'field' | 'action_type', entityType: string) =>
    (
      await rows(
        sql`SELECT c.code FROM ${sql.raw(`automation_rules_engine_${table}`)} c
          JOIN automation_rules_engine_entity e ON e.id = c.entity_id
          WHERE e.entity_type = ${entityType}`,
      )
    )
      .map((row) => row.code as string)
      .sort((a, b) => a.localeCompare(b));

  /**
   * A restart starts with an empty in-memory registry and runs the same boot hooks against the
   * persisted catalog: emptying the registry is the part of a restart this suite can reproduce
   * without booting a second application.
   */
  const reboot = async () => {
    const registryState = registry as unknown as {
      entities: Map<string, unknown>;
      operators: Map<string, unknown>;
    };
    registryState.entities.delete(ENTITY_TYPE);
    for (const code of ['EXISTS', 'NOT_EXISTS', 'EQUALS', 'NOT_EQUALS']) {
      registryState.operators.delete(code);
    }

    await moduleRef
      .get(AutomationRulesEngineBuiltInOperatorsRegistration, { strict: false })
      .onApplicationBootstrap();
    await moduleRef.get(FixtureRulesEngineRegistration, { strict: false }).onApplicationBootstrap();
  };

  // ---- cleanup ---------------------------------------------------------------------------------

  /** Every rule this suite named, plus every rule of the probe entity (the suite owns it). */
  const purgeRules = async () => {
    const owned = sql`SELECT r.id FROM automation_rules_engine_rule r
      LEFT JOIN automation_rules_engine_entity e ON e.id = r.entity_id
      WHERE r.name LIKE ${`${NAME_PREFIX}%`} OR e.entity_type = ${PROBE_ENTITY_TYPE}`;

    await db.execute(sql`DELETE FROM automation_rules_engine_action WHERE rule_id IN (${owned})`);
    await db.execute(
      sql`DELETE FROM automation_rules_engine_condition WHERE rule_id IN (${owned})`,
    );
    await db.execute(sql`DELETE FROM automation_rules_engine_rule WHERE id IN (${owned})`);
  };

  /** Catalog rows the suite created itself: the probe, the dropped codes and the new operator. */
  const purgeOwnCatalog = async () => {
    await db.execute(sql`DELETE FROM automation_rules_engine_field WHERE entity_id IN
      (SELECT id FROM automation_rules_engine_entity WHERE entity_type = ${PROBE_ENTITY_TYPE})
      OR (code IN ('LEGACY', 'DROPPED_FROM_CODE') AND entity_id IN
      (SELECT id FROM automation_rules_engine_entity WHERE entity_type = ${ENTITY_TYPE}))`);
    await db.execute(sql`DELETE FROM automation_rules_engine_action_type WHERE entity_id IN
      (SELECT id FROM automation_rules_engine_entity WHERE entity_type = ${PROBE_ENTITY_TYPE})
      OR (code = 'OLD_ACTION' AND entity_id IN
      (SELECT id FROM automation_rules_engine_entity WHERE entity_type = ${ENTITY_TYPE}))`);
    await db.execute(
      sql`DELETE FROM automation_rules_engine_entity WHERE entity_type = ${PROBE_ENTITY_TYPE}`,
    );
    await db.execute(sql`DELETE FROM automation_rules_engine_operator WHERE code = 'STARTS_WITH'`);
  };

  const purgeItems = async () => {
    if (itemIds.length === 0) return;

    const list = sql.join(
      itemIds.map((id) => sql`${id}`),
      sql`, `,
    );

    await db.execute(sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${list})`);
    await db.execute(sql`DELETE FROM fixture_stateful_item WHERE id IN (${list})`);
    itemIds.length = 0;
  };

  // ---- fixture items ---------------------------------------------------------------------------

  const loadItem = async (id: string): Promise<FixtureItem> => {
    const row = (
      await rows(
        sql`SELECT id, code, channel, state_id FROM fixture_stateful_item WHERE id = ${id}`,
      )
    )[0];

    return {
      id: row.id as string,
      code: row.code as string,
      channel: row.channel as string | null,
      stateId: row.state_id as string,
    };
  };

  /** Creates an item through the API, so it enters the machine at its initial state. */
  const newItem = async (channel?: string): Promise<FixtureItem> => {
    const id = randomUUID();
    const res = await graphql(
      `
        mutation ($payload: FixtureCreateStatefulItemInput!) {
          fixtureCreateStatefulItem(payload: $payload) {
            id
          }
        }
      `,
      { payload: { id, code: `${RUN_PREFIX}${id.slice(0, 8)}`, channel } },
    );

    expect(res.body.errors).toBeUndefined();
    itemIds.push(id);

    return loadItem(id);
  };

  const moveAutomatic = (id: string, toCode: string) =>
    moduleRef
      .get(FixtureTransitionStatefulItemHandler, { strict: false })
      .main({ id, toStateId: stateIds[toCode] }, {}, { isAutomatic: true });

  const stateCodeOf = async (id: string) =>
    (
      await rows(sql`SELECT s.code FROM fixture_stateful_item i
        JOIN automation_state_machine_state s ON s.id = i.state_id WHERE i.id = ${id}`)
    )[0].code as string;

  const automaticHistoryCount = (id: string) =>
    count(sql`SELECT count(*) AS n FROM automation_state_machine_history
      WHERE item_id = ${id} AND is_automatic = true`);

  const storedChannel = async (id: string) =>
    (await rows(sql`SELECT channel FROM fixture_stateful_item WHERE id = ${id}`))[0].channel;

  // ---- rules -----------------------------------------------------------------------------------

  const ruleName = (label: string) => `${RUN_PREFIX}${label}`;

  /** Inserts a rule with its conditions and actions straight into the tables, in call order. */
  const createRule = async (spec: RuleSpec): Promise<string> => {
    const entityType = spec.entityType ?? ENTITY_TYPE;
    const ruleId = randomUUID();

    await db.execute(sql`INSERT INTO automation_rules_engine_rule
      (id, entity_id, name, priority, is_active, created_at)
      VALUES (${ruleId}, ${await entityId(entityType)}, ${ruleName(spec.name)}, ${spec.priority},
        ${spec.isActive ?? true}, NOW())`);

    for (const condition of spec.conditions ?? []) {
      await db.execute(sql`INSERT INTO automation_rules_engine_condition
        (id, rule_id, field_id, operator_id, value, created_at)
        VALUES (${randomUUID()}, ${ruleId}, ${await fieldId(entityType, condition.field)},
          ${await operatorId(condition.operator)}, ${condition.value ?? null}, NOW())`);
    }

    for (const action of spec.actions ?? []) {
      await db.execute(sql`INSERT INTO automation_rules_engine_action
        (id, rule_id, action_type_id, parameters, sort, created_at)
        VALUES (${randomUUID()}, ${ruleId}, ${await actionTypeId(entityType, action.type)},
          ${action.parameters ? JSON.stringify(action.parameters) : null}::jsonb,
          ${action.sort ?? 0}, NOW())`);
    }

    return ruleId;
  };

  const evaluate = (
    item: { id: string },
    entityType = ENTITY_TYPE,
    options: RepositoryOptions = {},
  ) => evaluator.evaluate(entityType, item, options);

  /** The results of the rules this suite named, in the order they ran. */
  const mine = (result: AutomationRulesEngineEvaluationResult) =>
    result.rules.filter((rule) => rule.ruleName.startsWith(RUN_PREFIX));

  const ruleOf = (result: AutomationRulesEngineEvaluationResult, label: string) =>
    mine(result).find(
      (rule) => rule.ruleName === ruleName(label),
    ) as AutomationRulesEngineRuleResult;

  const orderOf = (result: AutomationRulesEngineEvaluationResult) =>
    mine(result).map((rule) => rule.ruleName.slice(RUN_PREFIX.length));

  const matchedLabels = (result: AutomationRulesEngineEvaluationResult) =>
    mine(result)
      .filter((rule) => rule.isMatched)
      .map((rule) => rule.ruleName.slice(RUN_PREFIX.length));

  // ---- probe entity ----------------------------------------------------------------------------

  const probeDeclaration = (): AutomationRulesEngineEntityDeclaration<{ id: string }> => {
    const findService = moduleRef.get(FixtureFindStatefulItemByIdService, { strict: false });
    const updateService = moduleRef.get(FixtureUpdateStatefulItemByIdService, {
      strict: false,
    });
    const readChannel = async (id: string, options: RepositoryOptions) =>
      (await findService.main(id, undefined, { repositoryOptions: options }))?.channel ?? null;
    const writeChannel = (id: string, channel: string, options: RepositoryOptions) =>
      updateService.main({ id, channel }, undefined, {
        repositoryOptions: options,
      });

    return {
      entityType: PROBE_ENTITY_TYPE,
      label: 'E2E rules engine probe',
      fields: [
        {
          code: 'COUNTED',
          label: 'Counted',
          valueType: 'TEXT',
          resolve: () => {
            probeCalls.counted += 1;

            return 'counted';
          },
        },
        {
          code: 'STORED_CHANNEL',
          label: 'Stored channel',
          valueType: 'TEXT',
          resolve: (item, options) => readChannel(item.id, options),
        },
        {
          code: 'BROKEN',
          label: 'Broken',
          valueType: 'TEXT',
          resolve: () => {
            throw new Error('resolver exploded');
          },
        },
      ],
      actions: [
        {
          code: 'COUNT_RUN',
          label: 'Count run',
          execute: async () => {
            probeCalls.actionRuns += 1;
          },
        },
        {
          code: 'WRITE_CHANNEL',
          label: 'Write channel',
          execute: (context) =>
            writeChannel(context.item.id, context.parameters.channel as string, context.options),
        },
        {
          code: 'WRITE_CHANNEL_THEN_FAIL',
          label: 'Write channel then fail',
          execute: async (context) => {
            await writeChannel(
              context.item.id,
              context.parameters.channel as string,
              context.options,
            );
            throw new Error('write then fail');
          },
        },
        {
          code: 'READ_CHANNEL',
          label: 'Read channel',
          execute: async (context) => ({
            seen: await readChannel(context.item.id, context.options),
          }),
        },
      ],
    };
  };

  // ---- boot ------------------------------------------------------------------------------------

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-rules-engine-keys-'));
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
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
    evaluator = moduleRef.get(AUTOMATION_RULES_ENGINE_EVALUATOR, { strict: false });
    registrar = moduleRef.get(AUTOMATION_RULES_ENGINE_REGISTRAR, { strict: false });
    registry = moduleRef.get(AutomationRulesEngineRegistryService, { strict: false });

    // A run that died halfway left rows behind: sweep them before the suite measures anything.
    await purgeRules();
    await purgeOwnCatalog();

    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-re-${ACCOUNT_ID}@test.local`}, ${`e2e-re-${ACCOUNT_ID}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: PERMISSIONS })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    for (const state of await rows(
      sql`SELECT s.id, s.code FROM automation_state_machine_state s
        JOIN automation_state_machine_machine m ON m.id = s.machine_id
        WHERE m.entity_type = ${ENTITY_TYPE}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }

    await registrar.registerEntity(probeDeclaration());
  }, 120_000);

  afterEach(async () => {
    await purgeRules();
    probeCalls.counted = 0;
    probeCalls.actionRuns = 0;
  });

  afterAll(async () => {
    await purgeRules();
    await purgeItems();
    await purgeOwnCatalog();
    await deleteAccessTokenFixtures(db);
    await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    await app.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  // =============================================================================================
  // Registration
  // =============================================================================================

  describe('registration', () => {
    it('holds the fixture entity with its fields, its actions and MOVE_TO_STATE', async () => {
      expect(await catalogCodes('field', ENTITY_TYPE)).toEqual(['CHANNEL', 'CODE', 'STATE']);
      // Containment, not equality: registration never deletes a catalog row, so a long-lived
      // database keeps action types a former fixture declared (e.g. RECORD_DESTINATIONS).
      expect(await catalogCodes('action_type', ENTITY_TYPE)).toEqual(
        expect.arrayContaining(['ASSOCIATE_PARTNER', 'FAIL', 'FORWARD', 'HOLD', 'MOVE_TO_STATE']),
      );
    });

    it('persists the declared value types of the fields and the typed parameters of the actions', async () => {
      const valueTypes = await rows(
        sql`SELECT f.code, f.value_type FROM automation_rules_engine_field f
          JOIN automation_rules_engine_entity e ON e.id = f.entity_id
          WHERE e.entity_type = ${ENTITY_TYPE}`,
      );
      const parameters = await rows(
        sql`SELECT t.code, t.parameters FROM automation_rules_engine_action_type t
          JOIN automation_rules_engine_entity e ON e.id = t.entity_id
          WHERE e.entity_type = ${ENTITY_TYPE}`,
      );
      const parametersOf = (code: string) =>
        parameters.find((row) => row.code === code)!.parameters;

      expect(
        Object.fromEntries(valueTypes.map((row) => [row.code as string, row.value_type])),
      ).toMatchObject({ CODE: 'TEXT', CHANNEL: 'TEXT', STATE: 'OPTIONS' });
      expect(parametersOf('FORWARD')).toEqual([
        { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
      ]);
      expect(parametersOf('HOLD')).toEqual([
        { code: 'days', label: 'Days', type: 'NUMBER', required: true },
      ]);
      expect(parametersOf('ASSOCIATE_PARTNER')).toEqual([
        { code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: true },
      ]);
      expect(parametersOf('MOVE_TO_STATE')).toEqual([
        { code: 'stateCode', label: 'State', type: 'OPTIONS', required: true },
      ]);
      expect(parametersOf('FAIL')).toBeNull();
    });

    it('holds only what an entity declared, with MOVE_TO_STATE only when it opted in', async () => {
      expect(await catalogCodes('field', PROBE_ENTITY_TYPE)).toEqual([
        'BROKEN',
        'COUNTED',
        'STORED_CHANNEL',
      ]);
      expect(await catalogCodes('action_type', PROBE_ENTITY_TYPE)).toEqual([
        'COUNT_RUN',
        'READ_CHANNEL',
        'WRITE_CHANNEL',
        'WRITE_CHANNEL_THEN_FAIL',
      ]);
    });

    it('registers the four PRD operators through the same path with their value flags', async () => {
      const operators = await rows(
        sql`SELECT code, requires_value FROM automation_rules_engine_operator
          WHERE code IN ('EXISTS', 'NOT_EXISTS', 'EQUALS', 'NOT_EQUALS')`,
      );

      expect(
        Object.fromEntries(operators.map((row) => [row.code as string, row.requires_value])),
      ).toEqual({ EXISTS: false, NOT_EXISTS: false, EQUALS: true, NOT_EQUALS: true });
    });

    it('re-registering on a later boot creates nothing, keeps a client label and keeps dropped codes', async () => {
      const counts = async () =>
        (
          await rows(sql`SELECT
            (SELECT count(*) FROM automation_rules_engine_entity WHERE entity_type = ${ENTITY_TYPE}) AS entities,
            (SELECT count(*) FROM automation_rules_engine_field f
               JOIN automation_rules_engine_entity e ON e.id = f.entity_id
               WHERE e.entity_type = ${ENTITY_TYPE} AND f.code <> 'DROPPED_FROM_CODE') AS fields,
            (SELECT count(*) FROM automation_rules_engine_action_type t
               JOIN automation_rules_engine_entity e ON e.id = t.entity_id
               WHERE e.entity_type = ${ENTITY_TYPE}) AS action_types,
            (SELECT count(*) FROM automation_rules_engine_operator) AS operators`)
        )[0];

      const codeFieldId = await fieldId(ENTITY_TYPE, 'CODE');
      const originalLabel = (
        await rows(sql`SELECT label FROM automation_rules_engine_field WHERE id = ${codeFieldId}`)
      )[0].label as string;

      // A catalog row the code no longer declares.
      await db.execute(sql`INSERT INTO automation_rules_engine_field
        (id, entity_id, code, label, created_at)
        VALUES (${randomUUID()}, ${await entityId(ENTITY_TYPE)}, 'DROPPED_FROM_CODE', 'Dropped', NOW())`);

      const rename = await graphql(
        `
          mutation ($payload: AutomationUpdateRulesEngineFieldByIdInput!) {
            automationUpdateRulesEngineFieldById(payload: $payload) {
              id
              label
            }
          }
        `,
        { payload: { id: codeFieldId, label: `Renamed ${RUN_KEY}` } },
      );
      expect(rename.body.errors).toBeUndefined();

      const before = await counts();

      try {
        await reboot();

        expect(await counts()).toEqual(before);
        expect(
          (
            await rows(
              sql`SELECT label FROM automation_rules_engine_field WHERE id = ${codeFieldId}`,
            )
          )[0].label,
        ).toBe(`Renamed ${RUN_KEY}`);
        expect(
          await count(sql`SELECT count(*) AS n FROM automation_rules_engine_field
            WHERE code = 'DROPPED_FROM_CODE'`),
        ).toBe(1);
      } finally {
        await graphql(
          `
            mutation ($payload: AutomationUpdateRulesEngineFieldByIdInput!) {
              automationUpdateRulesEngineFieldById(payload: $payload) {
                id
              }
            }
          `,
          { payload: { id: codeFieldId, label: originalLabel } },
        );
        await db.execute(
          sql`DELETE FROM automation_rules_engine_field WHERE code = 'DROPPED_FROM_CODE'`,
        );
      }
    });

    it('syncs the code-owned metadata on reboot without touching a label or a dropped code', async () => {
      const channelId = await fieldId(ENTITY_TYPE, 'CHANNEL');
      const holdId = await actionTypeId(ENTITY_TYPE, 'HOLD');
      const labelOf = async (table: string, id: string) =>
        (
          await rows(
            sql`SELECT label FROM ${sql.raw(`automation_rules_engine_${table}`)} WHERE id = ${id}`,
          )
        )[0].label as string;
      const originalLabels = {
        channel: await labelOf('field', channelId),
        hold: await labelOf('action_type', holdId),
      };

      // A code the declaration no longer lists keeps the metadata it last had.
      await db.execute(sql`INSERT INTO automation_rules_engine_field
        (id, entity_id, code, label, value_type, created_at)
        VALUES (${randomUUID()}, ${await entityId(ENTITY_TYPE)}, 'DROPPED_FROM_CODE', 'Dropped', 'NUMBER', NOW())`);
      await db.execute(sql`UPDATE automation_rules_engine_field
        SET value_type = 'NUMBER', label = ${`Renamed ${RUN_KEY}`} WHERE id = ${channelId}`);
      await db.execute(sql`UPDATE automation_rules_engine_action_type
        SET parameters = NULL, label = ${`Renamed ${RUN_KEY}`} WHERE id = ${holdId}`);

      try {
        await reboot();

        const channel = (
          await rows(
            sql`SELECT value_type, label FROM automation_rules_engine_field WHERE id = ${channelId}`,
          )
        )[0];
        const hold = (
          await rows(
            sql`SELECT parameters, label FROM automation_rules_engine_action_type WHERE id = ${holdId}`,
          )
        )[0];

        expect(channel).toEqual({ value_type: 'TEXT', label: `Renamed ${RUN_KEY}` });
        expect(hold).toEqual({
          parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
          label: `Renamed ${RUN_KEY}`,
        });
        expect(
          (
            await rows(
              sql`SELECT value_type FROM automation_rules_engine_field WHERE code = 'DROPPED_FROM_CODE'`,
            )
          )[0].value_type,
        ).toBe('NUMBER');
      } finally {
        await db.execute(sql`UPDATE automation_rules_engine_field
          SET label = ${originalLabels.channel} WHERE id = ${channelId}`);
        await db.execute(sql`UPDATE automation_rules_engine_action_type
          SET label = ${originalLabels.hold} WHERE id = ${holdId}`);
        await db.execute(
          sql`DELETE FROM automation_rules_engine_field WHERE code = 'DROPPED_FROM_CODE'`,
        );
      }
    });

    it('writes nothing to the catalog on a reboot when the metadata is unchanged', async () => {
      // `xmin` is the id of the transaction that last wrote a row: any UPDATE changes it.
      const lastWriters = async () =>
        (
          await rows(sql`SELECT
            (SELECT string_agg(f.xmin::text, ',' ORDER BY f.id)
               FROM automation_rules_engine_field f
               JOIN automation_rules_engine_entity e ON e.id = f.entity_id
               WHERE e.entity_type = ${ENTITY_TYPE}) AS fields,
            (SELECT string_agg(t.xmin::text, ',' ORDER BY t.id)
               FROM automation_rules_engine_action_type t
               JOIN automation_rules_engine_entity e ON e.id = t.entity_id
               WHERE e.entity_type = ${ENTITY_TYPE}) AS action_types`)
        )[0];
      const before = await lastWriters();

      await reboot();

      expect(await lastWriters()).toEqual(before);
    });

    it('fails the boot naming the entity and the field, before any write, on a missing value type', async () => {
      const entityType = `E2eMissingValueType${RUN_KEY}`;

      await expect(
        registrar.registerEntity({
          entityType,
          label: 'Untyped',
          fields: [{ code: 'CODE', label: 'Code', resolve: () => null } as never],
          actions: [],
        }),
      ).rejects.toThrow(new RegExp(`${entityType}.*"CODE".*value type`));

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });

    it('fails the boot naming the entity, the action and the parameter, on an options type without a resolver', async () => {
      const entityType = `E2eNoResolver${RUN_KEY}`;

      await expect(
        registrar.registerEntity({
          entityType,
          label: 'No resolver',
          fields: [],
          actions: [
            {
              code: 'ASSOCIATE',
              label: 'Associate',
              parameters: [
                { code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: true },
              ],
              execute: async () => undefined,
            },
          ],
        }),
      ).rejects.toThrow(new RegExp(`${entityType}.*"ASSOCIATE".*"partnerCode".*resolver`));

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });

    it('fails the boot for the same entity type registered twice in one process', async () => {
      await expect(registrar.registerEntity(probeDeclaration())).rejects.toThrow(
        `"${PROBE_ENTITY_TYPE}" is already registered`,
      );
    });

    it('fails the boot naming the entity and the code, before any write, on a duplicate field code', async () => {
      const entityType = `E2eDuplicateDeclaration${RUN_KEY}`;
      const resolve = () => null;

      await expect(
        registrar.registerEntity({
          entityType,
          label: 'Duplicate',
          fields: [
            { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve },
            { code: 'CODE', label: 'Code again', valueType: 'TEXT', resolve },
          ],
          actions: [],
        }),
      ).rejects.toThrow(`${entityType}`);

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });

    it('rejects a consumer action that uses the reserved MOVE_TO_STATE code', async () => {
      const entityType = `E2eReservedAction${RUN_KEY}`;

      await expect(
        registrar.registerEntity({
          entityType,
          label: 'Reserved',
          fields: [],
          actions: [{ code: 'MOVE_TO_STATE', label: 'Mine', execute: async () => undefined }],
        }),
      ).rejects.toThrow('MOVE_TO_STATE');

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });
  });

  describe('the catalog is not client-writable', () => {
    it.each(['Entity', 'Field', 'Operator', 'ActionType'])(
      'exposes no create or delete operation for the %s catalog over GraphQL',
      async (module) => {
        for (const operation of [
          `automationCreateRulesEngine${module}(payload: {})`,
          `automationDeleteRulesEngine${module}ById(id: "${randomUUID()}")`,
        ]) {
          const res = await graphql(`mutation { ${operation} { id } }`);

          expect(res.body.errors?.[0]?.message).toContain('Cannot query field');
        }
      },
    );

    it('rejects a client that sends a value type or parameters, and keeps what the code wrote', async () => {
      const codeFieldId = await fieldId(ENTITY_TYPE, 'CODE');

      const field = await graphql(
        `
          mutation ($payload: AutomationUpdateRulesEngineFieldByIdInput!) {
            automationUpdateRulesEngineFieldById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: codeFieldId, valueType: 'NUMBER' } },
      );
      const actionType = await graphql(
        `
          mutation ($payload: AutomationUpdateRulesEngineActionTypeByIdInput!) {
            automationUpdateRulesEngineActionTypeById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: await actionTypeId(ENTITY_TYPE, 'HOLD'), parameters: [] } },
      );

      expect(field.body.errors?.[0]?.message).toContain('valueType');
      expect(actionType.body.errors?.[0]?.message).toContain('parameters');
      expect(
        (
          await rows(
            sql`SELECT value_type FROM automation_rules_engine_field WHERE id = ${codeFieldId}`,
          )
        )[0].value_type,
      ).toBe('TEXT');
    });

    it.each([
      ['rules-engine-entity', 'create'],
      ['rules-engine-field', 'create'],
      ['rules-engine-operator', 'create'],
      ['rules-engine-action-type', 'create'],
    ])('exposes no REST route to %s/%s', async (module, operation) => {
      await request(app.getHttpServer())
        .post(`/automation/${module}/${operation}`)
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(404);
    });
  });

  // =============================================================================================
  // Options query
  // =============================================================================================

  describe('options query', () => {
    const optionsQuery = `
      query ($payload: AutomationGetOptionsRulesEngineEntityInput!) {
        automationGetOptionsRulesEngineEntity(payload: $payload) {
          code
          label
        }
      }
    `;

    const options = async (target: Record<string, unknown>) =>
      graphql(optionsQuery, { payload: { entityId: await entityId(ENTITY_TYPE), ...target } });

    const partner = { actionTypeCode: 'ASSOCIATE_PARTNER', parameterCode: 'partnerCode' };

    it('searches a reference parameter and returns code and label pairs', async () => {
      const res = await options({ ...partner, search: 'acm' });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data!.automationGetOptionsRulesEngineEntity).toEqual([
        { code: 'P-1', label: 'Acme Corporation' },
      ]);
    });

    it('resolves stored codes to their labels', async () => {
      const res = await options({ ...partner, codes: ['P-1', 'P-2'] });

      expect(res.body.errors).toBeUndefined();
      expect(
        res.body
          .data!.automationGetOptionsRulesEngineEntity.map((option: Row) => option.code)
          .sort((a: string, b: string) => a.localeCompare(b)),
      ).toEqual(['P-1', 'P-2']);
    });

    it('answers the options of a field', async () => {
      const res = await options({ fieldCode: 'STATE', search: 'ready' });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data!.automationGetOptionsRulesEngineEntity).toEqual([
        { code: 'READY', label: 'Ready' },
      ]);
    });

    it('lists the states of the entity machine as the options of MOVE_TO_STATE stateCode', async () => {
      const res = await options({ actionTypeCode: 'MOVE_TO_STATE', parameterCode: 'stateCode' });

      expect(res.body.errors).toBeUndefined();
      expect(
        res.body.data!.automationGetOptionsRulesEngineEntity.map((option: Row) => option.code),
      ).toEqual(expect.arrayContaining(['RECEIVED', 'READY']));
    });

    it('answers over REST with the same options', async () => {
      const res = await request(app.getHttpServer())
        .post('/automation/rules-engine-entity/get-options')
        .set('Authorization', `Bearer ${token}`)
        .send({ entityId: await entityId(ENTITY_TYPE), ...partner, search: 'contoso' })
        .expect(200);

      expect(res.body).toEqual([{ code: 'P-2', label: 'Contoso Ltd' }]);
    });

    it.each([
      ['no target', {}, 'rulesEngineOptionsTargetInvalid'],
      [
        'a field and an action parameter',
        { fieldCode: 'STATE', ...partner },
        'rulesEngineOptionsTargetInvalid',
      ],
      ['a field of another entity', { fieldCode: 'COUNTED' }, 'rulesEngineOptionsFieldUnknown'],
      [
        'an action type of another entity',
        { actionTypeCode: 'COUNT_RUN', parameterCode: 'x' },
        'rulesEngineOptionsActionTypeUnknown',
      ],
      [
        'a parameter the action does not declare',
        { actionTypeCode: 'ASSOCIATE_PARTNER', parameterCode: 'other' },
        'rulesEngineOptionsParameterUnknown',
      ],
      [
        'a field whose type takes no options',
        { fieldCode: 'CODE' },
        'rulesEngineOptionsTypeWithoutOptions',
      ],
      [
        'a parameter whose type takes no options',
        { actionTypeCode: 'HOLD', parameterCode: 'days' },
        'rulesEngineOptionsTypeWithoutOptions',
      ],
    ])('rejects %s with a translated error', async (_name, target, key) => {
      const res = await options(target);

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: `automation.error.${key}`,
      });
    });

    it('rejects an unknown entity with a translated error', async () => {
      const res = await graphql(optionsQuery, {
        payload: { entityId: randomUUID(), fieldCode: 'CODE' },
      });

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineOptionsEntityUnknown',
      });
    });

    it('rejects a catalog code that the running code does not register', async () => {
      await db.execute(sql`INSERT INTO automation_rules_engine_field
        (id, entity_id, code, label, created_at)
        VALUES (${randomUUID()}, ${await entityId(ENTITY_TYPE)}, 'DROPPED_FROM_CODE', 'Dropped', NOW())`);

      const res = await options({ fieldCode: 'DROPPED_FROM_CODE' });

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineOptionsNotRegistered',
      });
      await db.execute(
        sql`DELETE FROM automation_rules_engine_field WHERE code = 'DROPPED_FROM_CODE'`,
      );
    });

    it('answers 401 to an anonymous caller over REST and GraphQL', async () => {
      await request(app.getHttpServer())
        .post('/automation/rules-engine-entity/get-options')
        .send({ entityId: await entityId(ENTITY_TYPE), ...partner })
        .expect(401);

      const anonymous = await request(app.getHttpServer())
        .post('/graphql')
        .set('Content-Type', 'application/json')
        .send({
          query: optionsQuery,
          variables: { payload: { entityId: await entityId(ENTITY_TYPE), ...partner } },
        });

      expect(anonymous.body.data?.automationGetOptionsRulesEngineEntity).toBeUndefined();
      expect(originalErrorOf(anonymous.body)).toMatchObject({ statusCode: 401 });
    });
  });

  // =============================================================================================
  // Configuration through the API
  // =============================================================================================

  describe('configuration', () => {
    it('configures a rule through the API and the next evaluation uses it', async () => {
      const item = await newItem();
      const ruleId = randomUUID();

      const created = await graphql(
        `
          mutation (
            $rule: AutomationCreateRulesEngineRuleInput!
            $condition: AutomationCreateRulesEngineConditionInput!
            $action: AutomationCreateRulesEngineActionInput!
          ) {
            rule: automationCreateRulesEngineRule(payload: $rule) {
              id
            }
            condition: automationCreateRulesEngineCondition(payload: $condition) {
              id
            }
            action: automationCreateRulesEngineAction(payload: $action) {
              id
            }
          }
        `,
        {
          rule: {
            id: ruleId,
            entityId: await entityId(ENTITY_TYPE),
            name: ruleName('api-configured'),
            priority: 10,
            isActive: true,
          },
          condition: {
            id: randomUUID(),
            ruleId,
            fieldId: await fieldId(ENTITY_TYPE, 'CODE'),
            operatorId: await operatorId('EQUALS'),
            value: item.code,
          },
          action: {
            id: randomUUID(),
            ruleId,
            actionTypeId: await actionTypeId(ENTITY_TYPE, 'FORWARD'),
            parameters: { recipients: RECIPIENTS },
            sort: 1,
          },
        },
      );
      expect(created.body.errors).toBeUndefined();

      const result = await evaluate(item);
      const rule = ruleOf(result, 'api-configured');

      expect(rule.isMatched).toBe(true);
      expect(rule.actions).toHaveLength(1);
      expect(rule.actions[0]).toMatchObject({
        actionTypeCode: 'FORWARD',
        status: 'succeeded',
        parameters: { recipients: RECIPIENTS },
      });
    });

    it('deletes a rule together with its conditions and actions', async () => {
      const ruleId = await createRule({
        name: 'to-delete',
        priority: 1,
        conditions: [
          { field: 'CODE', operator: 'EQUALS', value: 'x' },
          { field: 'CHANNEL', operator: 'EXISTS' },
        ],
        actions: [{ type: 'FAIL' }],
      });

      const res = await graphql(
        `
          mutation ($id: ID!) {
            automationDeleteRulesEngineRuleById(id: $id) {
              id
            }
          }
        `,
        { id: ruleId },
      );
      expect(res.body.errors).toBeUndefined();

      expect(
        await count(sql`SELECT
          (SELECT count(*) FROM automation_rules_engine_rule WHERE id = ${ruleId})
          + (SELECT count(*) FROM automation_rules_engine_condition WHERE rule_id = ${ruleId})
          + (SELECT count(*) FROM automation_rules_engine_action WHERE rule_id = ${ruleId}) AS n`),
      ).toBe(0);
    });
  });

  describe('save-time guards through the API', () => {
    const createCondition = (variables: Record<string, unknown>) =>
      graphql(
        `
          mutation ($payload: AutomationCreateRulesEngineConditionInput!) {
            automationCreateRulesEngineCondition(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: randomUUID(), ...variables } },
      );

    const conditionsOf = (ruleId: string) =>
      count(
        sql`SELECT count(*) AS n FROM automation_rules_engine_condition WHERE rule_id = ${ruleId}`,
      );

    it('rejects a condition on a field of another entity with a translated error and persists nothing', async () => {
      const ruleId = await createRule({ name: 'guard-foreign-field', priority: 1 });

      const res = await createCondition({
        ruleId,
        fieldId: await fieldId(PROBE_ENTITY_TYPE, 'COUNTED'),
        operatorId: await operatorId('EXISTS'),
      });

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineConditionFieldForeign',
      });
      expect(await conditionsOf(ruleId)).toBe(0);
    });

    it('rejects updating a condition to a field of another entity and keeps the row', async () => {
      const ruleId = await createRule({
        name: 'guard-foreign-field-update',
        priority: 1,
        conditions: [{ field: 'CODE', operator: 'EXISTS' }],
      });
      const condition = (
        await rows(
          sql`SELECT id, field_id FROM automation_rules_engine_condition WHERE rule_id = ${ruleId}`,
        )
      )[0];

      const res = await graphql(
        `
          mutation ($payload: AutomationUpdateRulesEngineConditionByIdInput!) {
            automationUpdateRulesEngineConditionById(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id: condition.id,
            fieldId: await fieldId(PROBE_ENTITY_TYPE, 'COUNTED'),
          },
        },
      );

      expect(originalErrorOf(res.body)).toMatchObject({
        translation: 'automation.error.rulesEngineConditionFieldForeign',
      });
      expect(
        (
          await rows(
            sql`SELECT field_id FROM automation_rules_engine_condition WHERE id = ${condition.id}`,
          )
        )[0].field_id,
      ).toBe(condition.field_id);
    });

    it('rejects an operator that takes a value saved without one', async () => {
      const ruleId = await createRule({ name: 'guard-missing-value', priority: 1 });

      const res = await createCondition({
        ruleId,
        fieldId: await fieldId(ENTITY_TYPE, 'CODE'),
        operatorId: await operatorId('EQUALS'),
      });

      expect(originalErrorOf(res.body)).toMatchObject({
        translation: 'automation.error.rulesEngineConditionValueRequired',
      });
      expect(await conditionsOf(ruleId)).toBe(0);
    });

    it('rejects an operator that takes no value saved with one', async () => {
      const ruleId = await createRule({ name: 'guard-superfluous-value', priority: 1 });

      const res = await createCondition({
        ruleId,
        fieldId: await fieldId(ENTITY_TYPE, 'CHANNEL'),
        operatorId: await operatorId('EXISTS'),
        value: 'x',
      });

      expect(originalErrorOf(res.body)).toMatchObject({
        translation: 'automation.error.rulesEngineConditionValueForbidden',
      });
      expect(await conditionsOf(ruleId)).toBe(0);
    });

    it('rejects an action of a type that belongs to another entity', async () => {
      const ruleId = await createRule({ name: 'guard-foreign-action', priority: 1 });

      const res = await graphql(
        `
          mutation ($payload: AutomationCreateRulesEngineActionInput!) {
            automationCreateRulesEngineAction(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id: randomUUID(),
            ruleId,
            actionTypeId: await actionTypeId(PROBE_ENTITY_TYPE, 'READ_CHANNEL'),
            sort: 1,
          },
        },
      );

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineActionTypeForeign',
      });
      expect(
        await count(
          sql`SELECT count(*) AS n FROM automation_rules_engine_action WHERE rule_id = ${ruleId}`,
        ),
      ).toBe(0);
    });
  });

  // =============================================================================================
  // Evaluation
  // =============================================================================================

  describe('evaluation', () => {
    it('runs a rule end to end: a forward, a failing action, a move to READY', async () => {
      const item = await newItem();
      await createRule({
        name: 'end-to-end',
        priority: 1,
        conditions: [{ field: 'CODE', operator: 'EQUALS', value: item.code }],
        actions: [
          { type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 1 },
          { type: 'FAIL', sort: 2 },
          { type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' }, sort: 3 },
        ],
      });

      const result = await evaluate(item);
      const rule = ruleOf(result, 'end-to-end');

      expect(rule.isMatched).toBe(true);
      expect(rule.actions.map((action) => [action.actionTypeCode, action.status])).toEqual([
        ['FORWARD', 'succeeded'],
        ['FAIL', 'failed'],
        ['MOVE_TO_STATE', 'succeeded'],
      ]);
      expect(rule.actions[0].output).toEqual({ recipients: RECIPIENTS });
      expect(rule.actions[1].error).toMatchObject({
        code: 'ACTION_FAILED',
        message: 'FAIL action always fails',
      });
      expect(await stateCodeOf(item.id)).toBe('READY');
      expect(await automaticHistoryCount(item.id)).toBe(1);
    });

    describe('operators', () => {
      const operatorRules = async () => {
        const conditions: [string, string, string, string?][] = [
          ['exists', 'CHANNEL', 'EXISTS'],
          ['not-exists', 'CHANNEL', 'NOT_EXISTS'],
          ['equals-5', 'CHANNEL', 'EQUALS', '5'],
          ['equals-6', 'CHANNEL', 'EQUALS', '6'],
          ['not-equals-5', 'CHANNEL', 'NOT_EQUALS', '5'],
          ['not-equals-6', 'CHANNEL', 'NOT_EQUALS', '6'],
        ];

        for (const [index, [name, field, operator, value]] of conditions.entries()) {
          await createRule({
            name,
            priority: index,
            conditions: [{ field, operator, value }],
          });
        }
      };

      it('evaluates EXISTS, NOT_EXISTS, EQUALS and NOT_EQUALS on a present channel', async () => {
        await operatorRules();

        const result = await evaluate(await newItem('5'));

        expect(matchedLabels(result)).toEqual(['exists', 'equals-5', 'not-equals-6']);
        expect(ruleOf(result, 'equals-5').conditions[0]).toMatchObject({
          fact: '5',
          outcome: 'held',
        });
      });

      it.each([
        ['absent', undefined],
        ['empty', ''],
      ])('treats an %s channel as not existing and as never equal', async (_label, channel) => {
        await operatorRules();
        const item = await newItem();
        await db.execute(
          sql`UPDATE fixture_stateful_item SET channel = ${channel ?? null} WHERE id = ${item.id}`,
        );

        const result = await evaluate(await loadItem(item.id));

        expect(matchedLabels(result)).toEqual(['not-exists', 'not-equals-5', 'not-equals-6']);
      });

      it('applies a newly registered operator without any change to the evaluator', async () => {
        await registrar.registerOperator({
          code: 'STARTS_WITH',
          label: 'Starts with',
          requiresValue: true,
          evaluate: (fact, value) => typeof fact === 'string' && fact.startsWith(value ?? ''),
        });
        const item = await newItem();
        await createRule({
          name: 'starts-with',
          priority: 1,
          conditions: [{ field: 'CODE', operator: 'STARTS_WITH', value: RUN_PREFIX }],
        });
        await createRule({
          name: 'starts-with-no',
          priority: 2,
          conditions: [{ field: 'CODE', operator: 'STARTS_WITH', value: 'zz-' }],
        });

        const result = await evaluate(item);

        expect(matchedLabels(result)).toEqual(['starts-with']);
        await expect(
          registrar.registerOperator({
            code: 'STARTS_WITH',
            label: 'Again',
            requiresValue: true,
            evaluate: () => true,
          }),
        ).rejects.toThrow('"STARTS_WITH" is already registered');
      });
    });

    describe('order and cumulative semantics', () => {
      it('runs every matching rule by ascending priority and skips the one that does not match', async () => {
        const item = await newItem();
        const matches = [{ field: 'CODE', operator: 'EQUALS', value: item.code }];
        await createRule({ name: 'p20', priority: 20, conditions: matches });
        await createRule({ name: 'p10', priority: 10, conditions: matches });
        await createRule({
          name: 'p15-no',
          priority: 15,
          conditions: [{ field: 'CODE', operator: 'EQUALS', value: 'nope' }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['p10', 'p15-no', 'p20']);
        expect(matchedLabels(result)).toEqual(['p10', 'p20']);
        expect(ruleOf(result, 'p15-no').actions).toEqual([]);
      });

      it('breaks a priority tie by creation order, whatever the names say', async () => {
        const item = await newItem();
        await createRule({ name: 'z-created-first', priority: 10 });
        await createRule({ name: 'a-created-second', priority: 10 });

        expect(orderOf(await evaluate(item))).toEqual(['z-created-first', 'a-created-second']);
      });

      it('runs the actions of a rule by ascending sort, then creation order', async () => {
        const item = await newItem();
        await createRule({
          name: 'action-order',
          priority: 1,
          actions: [
            { type: 'FAIL', sort: 2 },
            { type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 1 },
            { type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' }, sort: 2 },
          ],
        });

        const rule = ruleOf(await evaluate(item), 'action-order');

        expect(rule.actions.map((action) => action.actionTypeCode)).toEqual([
          'FORWARD',
          'FAIL',
          'MOVE_TO_STATE',
        ]);
      });

      it('lets a later rule match on the effect of an earlier rule', async () => {
        const item = await newItem();
        await createRule({
          name: 'a-moves',
          priority: 1,
          conditions: [{ field: 'STATE', operator: 'EQUALS', value: 'RECEIVED' }],
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' } }],
        });
        await createRule({
          name: 'b-sees-ready',
          priority: 2,
          conditions: [{ field: 'STATE', operator: 'EQUALS', value: 'READY' }],
          actions: [{ type: 'FAIL' }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['a-moves', 'b-sees-ready']);
        expect(ruleOf(result, 'b-sees-ready')).toMatchObject({ isMatched: true });
        expect(ruleOf(result, 'b-sees-ready').conditions[0]).toMatchObject({ fact: 'READY' });
        expect(ruleOf(result, 'b-sees-ready').actions).toHaveLength(1);
      });

      it('does not evaluate an earlier rule again after a later rule moved the item', async () => {
        const item = await newItem();
        await createRule({
          name: 'b-first',
          priority: 1,
          conditions: [{ field: 'STATE', operator: 'EQUALS', value: 'READY' }],
          actions: [{ type: 'FAIL' }],
        });
        await createRule({
          name: 'a-moves-later',
          priority: 2,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' } }],
        });

        const result = await evaluate(item);

        expect(mine(result).filter((rule) => rule.ruleName === ruleName('b-first'))).toHaveLength(
          1,
        );
        expect(ruleOf(result, 'b-first')).toMatchObject({ isMatched: false, actions: [] });
        expect(await stateCodeOf(item.id)).toBe('READY');
      });

      it('matches a rule with no conditions and ignores an inactive one', async () => {
        const item = await newItem();
        await createRule({ name: 'no-conditions', priority: 1 });
        await createRule({
          name: 'inactive',
          priority: 2,
          isActive: false,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' } }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['no-conditions']);
        expect(ruleOf(result, 'no-conditions').isMatched).toBe(true);
        expect(await stateCodeOf(item.id)).toBe('RECEIVED');
      });

      it('re-runs the actions on every call and reads the configuration again each time', async () => {
        const item = await newItem();
        const ruleId = await createRule({
          name: 're-evaluated',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          actions: [{ type: 'COUNT_RUN' }],
        });

        const first = await evaluate(item, PROBE_ENTITY_TYPE);
        const second = await evaluate(item, PROBE_ENTITY_TYPE);

        for (const result of [first, second]) {
          expect(ruleOf(result, 're-evaluated').actions[0]).toMatchObject({ status: 'succeeded' });
        }
        expect(probeCalls.actionRuns).toBe(2);

        await db.execute(
          sql`UPDATE automation_rules_engine_rule SET is_active = false WHERE id = ${ruleId}`,
        );

        expect(orderOf(await evaluate(item, PROBE_ENTITY_TYPE))).toEqual([]);
        expect(probeCalls.actionRuns).toBe(2);
      });
    });

    describe('failure isolation', () => {
      it('rolls back only the failing action between two succeeding ones', async () => {
        const item = await newItem();
        await createRule({
          name: 'abc',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          actions: [
            { type: 'WRITE_CHANNEL', parameters: { channel: 'from-a' }, sort: 1 },
            { type: 'WRITE_CHANNEL_THEN_FAIL', parameters: { channel: 'from-b' }, sort: 2 },
            { type: 'READ_CHANNEL', sort: 3 },
          ],
        });

        const rule = ruleOf(await evaluate(item, PROBE_ENTITY_TYPE), 'abc');

        expect(rule.actions.map((action) => action.status)).toEqual([
          'succeeded',
          'failed',
          'succeeded',
        ]);
        expect(rule.actions[1].error).toMatchObject({ message: 'write then fail' });
        // C ran after B and saw A's write without B's.
        expect(rule.actions[2].output).toEqual({ seen: 'from-a' });
        expect(await storedChannel(item.id)).toBe('from-a');
      });

      it('lets a later rule see the rolled-back state, not the failed action write', async () => {
        const item = await newItem();
        await createRule({
          name: 'writes-then-fails',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          actions: [
            { type: 'WRITE_CHANNEL', parameters: { channel: 'before' }, sort: 1 },
            { type: 'WRITE_CHANNEL_THEN_FAIL', parameters: { channel: 'after' }, sort: 2 },
          ],
        });
        await createRule({
          name: 'sees-before',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'STORED_CHANNEL', operator: 'EQUALS', value: 'before' }],
        });
        await createRule({
          name: 'sees-after',
          priority: 3,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'STORED_CHANNEL', operator: 'EQUALS', value: 'after' }],
        });

        const result = await evaluate(item, PROBE_ENTITY_TYPE);

        expect(ruleOf(result, 'sees-before').isMatched).toBe(true);
        expect(ruleOf(result, 'sees-after').isMatched).toBe(false);
      });

      it('rolls back every write of the evaluation when the consumer transaction rolls back', async () => {
        const item = await newItem();
        await createRule({
          name: 'in-consumer-transaction',
          priority: 1,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' } }],
        });
        const sentinel = new Error('consumer rolls back');
        let result: AutomationRulesEngineEvaluationResult | undefined;

        await expect(
          db.transaction(async (transaction) => {
            result = await evaluate(item, ENTITY_TYPE, { transaction });

            throw sentinel;
          }),
        ).rejects.toBe(sentinel);

        expect(ruleOf(result!, 'in-consumer-transaction').actions[0].status).toBe('succeeded');
        expect(await stateCodeOf(item.id)).toBe('RECEIVED');
        expect(await automaticHistoryCount(item.id)).toBe(0);
      });
    });

    describe('facts', () => {
      it('resolves a shared fact once while no action runs', async () => {
        const item = await newItem();
        const never = (value: string) => ({ field: 'COUNTED', operator: 'EQUALS', value });
        await createRule({
          name: 'first',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }, never('no-1')],
        });
        await createRule({
          name: 'second',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [never('no-2')],
        });

        await evaluate(item, PROBE_ENTITY_TYPE);

        expect(probeCalls.counted).toBe(1);
      });

      it('resolves the fact again for the rule after one that ran an action', async () => {
        const item = await newItem();
        await createRule({
          name: 'acts',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }],
          actions: [{ type: 'READ_CHANNEL' }],
        });
        await createRule({
          name: 'reads-again',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }],
        });

        await evaluate(item, PROBE_ENTITY_TYPE);

        expect(probeCalls.counted).toBe(2);
      });

      it('reports a throwing resolver as an error, does not match its rule and evaluates the rest', async () => {
        const item = await newItem();
        await createRule({
          name: 'broken',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'BROKEN', operator: 'EXISTS' }],
        });
        await createRule({
          name: 'healthy',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }],
        });

        const result = await evaluate(item, PROBE_ENTITY_TYPE);

        expect(ruleOf(result, 'broken').isMatched).toBe(false);
        expect(ruleOf(result, 'broken').conditions[0]).toMatchObject({
          outcome: 'error',
          error: { code: 'FACT_RESOLUTION_FAILED' },
        });
        expect(ruleOf(result, 'broken').conditions[0].error!.message).toContain(
          'resolver exploded',
        );
        expect(ruleOf(result, 'healthy').isMatched).toBe(true);
      });
    });

    describe('codes the running code no longer registers', () => {
      beforeAll(async () => {
        const fixtureEntityId = await entityId(ENTITY_TYPE);

        await db.execute(sql`INSERT INTO automation_rules_engine_field
          (id, entity_id, code, label, created_at)
          VALUES (${randomUUID()}, ${fixtureEntityId}, 'LEGACY', 'Legacy', NOW())`);
        await db.execute(sql`INSERT INTO automation_rules_engine_action_type
          (id, entity_id, code, label, created_at)
          VALUES (${randomUUID()}, ${fixtureEntityId}, 'OLD_ACTION', 'Old action', NOW())`);
      });

      it('reports a condition on a dropped field as an error naming it, and the rule does not match', async () => {
        const item = await newItem();
        await createRule({
          name: 'dropped-field',
          priority: 1,
          conditions: [{ field: 'LEGACY', operator: 'EXISTS' }],
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' } }],
        });
        await createRule({ name: 'other', priority: 2 });

        const result = await evaluate(item);

        expect(ruleOf(result, 'dropped-field').isMatched).toBe(false);
        expect(ruleOf(result, 'dropped-field').conditions[0]).toMatchObject({
          outcome: 'error',
          error: { code: 'FIELD_NOT_REGISTERED' },
        });
        expect(ruleOf(result, 'dropped-field').conditions[0].error!.message).toContain('LEGACY');
        expect(ruleOf(result, 'other').isMatched).toBe(true);
        expect(await stateCodeOf(item.id)).toBe('RECEIVED');
      });

      it('reports an action of a dropped type as failed naming it while the others still run', async () => {
        const item = await newItem();
        await createRule({
          name: 'dropped-action',
          priority: 1,
          actions: [
            { type: 'OLD_ACTION', sort: 1 },
            { type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 2 },
          ],
        });

        const rule = ruleOf(await evaluate(item), 'dropped-action');

        expect(rule.actions[0]).toMatchObject({
          status: 'failed',
          error: { code: 'ACTION_TYPE_NOT_REGISTERED' },
        });
        expect(rule.actions[0].error!.message).toContain('OLD_ACTION');
        expect(rule.actions[1].status).toBe('succeeded');
      });

      it('throws when no registration declared the entity type', async () => {
        const item = await newItem();

        await expect(evaluate(item, `NeverRegistered${RUN_KEY}`)).rejects.toThrow(
          'is not registered',
        );
      });
    });

    describe('MOVE_TO_STATE', () => {
      const move = (stateCode: string, name = `move-${stateCode}`) =>
        createRule({
          name,
          priority: 1,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode } }],
        });

      it('moves the item as an automatic transition and writes one history row', async () => {
        const item = await newItem();
        await move('READY');

        const rule = ruleOf(await evaluate(item), 'move-READY');

        expect(rule.actions[0]).toMatchObject({
          status: 'succeeded',
          output: { toStateCode: 'READY' },
        });
        expect(await stateCodeOf(item.id)).toBe('READY');
        expect(await automaticHistoryCount(item.id)).toBe(1);
        expect(
          (
            await rows(sql`SELECT account_id FROM automation_state_machine_history
              WHERE item_id = ${item.id} AND is_automatic = true`)
          )[0].account_id,
        ).toBeNull();
      });

      it('fails the action when the machine has no automatic edge and leaves the item alone', async () => {
        const item = await newItem();
        await move('SENT');

        const rule = ruleOf(await evaluate(item), 'move-SENT');

        expect(rule.actions[0]).toMatchObject({
          status: 'failed',
          error: { code: 'ACTION_FAILED' },
        });
        expect(await stateCodeOf(item.id)).toBe('RECEIVED');
        expect(await automaticHistoryCount(item.id)).toBe(0);
      });

      it('succeeds without a history row when the item is already in the target state', async () => {
        const item = await newItem();
        await moveAutomatic(item.id, 'READY');
        const historyBefore = await automaticHistoryCount(item.id);
        await move('READY');

        const rule = ruleOf(await evaluate(await loadItem(item.id)), 'move-READY');

        expect(rule.actions[0]).toMatchObject({
          status: 'succeeded',
          output: { isUnchanged: true },
        });
        expect(await stateCodeOf(item.id)).toBe('READY');
        expect(await automaticHistoryCount(item.id)).toBe(historyBefore);
      });

      it('fails the action for a state code the machine does not have', async () => {
        const item = await newItem();
        await move('NOT_A_STATE');

        const rule = ruleOf(await evaluate(item), 'move-NOT_A_STATE');

        expect(rule.actions[0]).toMatchObject({ status: 'failed' });
        expect(rule.actions[0].error!.message).toContain('NOT_A_STATE');
      });

      it('starts each of two moves in one evaluation from the state the previous one left', async () => {
        const item = await newItem();
        await createRule({
          name: 'two-moves',
          priority: 1,
          actions: [
            { type: 'MOVE_TO_STATE', parameters: { stateCode: 'READY' }, sort: 1 },
            { type: 'MOVE_TO_STATE', parameters: { stateCode: 'SENT' }, sort: 2 },
          ],
        });

        const rule = ruleOf(await evaluate(item), 'two-moves');

        expect(rule.actions.map((action) => action.status)).toEqual(['succeeded', 'succeeded']);
        expect(await stateCodeOf(item.id)).toBe('SENT');
        expect(await automaticHistoryCount(item.id)).toBe(2);
      });
    });

    describe('the fixture actions', () => {
      it.each([
        ['FORWARD', { recipients: RECIPIENTS }],
        ['HOLD', { days: 3 }],
        ['ASSOCIATE_PARTNER', { partnerCode: 'P-1' }],
      ])('%s succeeds and returns its parameters as output', async (type, parameters) => {
        await createRule({ name: 'fixture-action', priority: 1, actions: [{ type, parameters }] });

        const rule = ruleOf(await evaluate(await newItem()), 'fixture-action');

        expect(rule.actions[0]).toMatchObject({ status: 'succeeded', output: parameters });
      });
    });
  });
});
