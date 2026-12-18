/**
 * E2E acceptance test — the configurable rules engine, proven end to end on the fixture bounded
 * context (`blueprint/fixture/stateful-item`), per `openspec/changes/add-rules-engine-decision-tables`
 * and the specs `rules-engine`, `rules-engine-consumer` and `rules-engine-decision-tables`.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive it the way a consumer and
 * an administrator would: the evaluation through the `AUTOMATION_RULES_ENGINE_EVALUATOR` port, the
 * configuration (decision tables, reorders, deletes, catalog labels, options) through GraphQL and
 * REST with `supertest`. The boot registration of `FixtureStatefulItem` runs when the app
 * initializes.
 *
 * Every rule of the suite is authored the only way the API allows: a one-row definition saved with
 * `automationSaveRulesEngineDefinition` (`authorRule`), whose generated rule the evaluator reads.
 * Rules, conditions and actions have no write operation of their own.
 *
 * Two kinds of rows, two lifetimes:
 * - The catalog written by the fixture registration (entity, fields, action types, operators) is
 *   permanent framework state, like a migration: this suite never deletes it.
 * - Everything the suite creates is removed in `afterAll` (and swept again in `beforeAll`, so a run
 *   that died halfway leaves nothing behind): definitions (named `e2e-re-*`) with their columns,
 *   rows, cells and generated rules, fixture items and their history, the test accounts, the
 *   `E2eRulesEngineProbe` entity with its catalog, the `STARTS_WITH` operator and the catalog rows
 *   that simulate a dropped code.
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
import { inSystemContext } from '../request-context/system-context.fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const ENTITY_TYPE = 'FixtureStatefulItem';
const PROBE_ENTITY_TYPE = 'E2eRulesEngineProbe';
const RUN_KEY = randomUUID().slice(0, 8);
const NAME_PREFIX = 'e2e-re-';
const RUN_PREFIX = `${NAME_PREFIX}${RUN_KEY}-`;

const ACCOUNT_ID = randomUUID();
const RECIPIENTS = ['1@contoso.com', '2@contoso.com'];

const STRUCTURE_PERMISSION = 'automation.rulesEngineDefinition.update';
const ROWS_PERMISSION = 'automation.rulesEngineDefinitionRow.update';

const PERMISSIONS = [
  'fixture.statefulItem.get',
  'fixture.statefulItem.create',
  'fixture.statefulItem.update',
  ...['rulesEngineRule', 'rulesEngineCondition', 'rulesEngineAction'].map(
    (module) => `automation.${module}.get`,
  ),
  'automation.rulesEngineField.get',
  'automation.rulesEngineField.update',
  'automation.rulesEngineEntity.get',
  'automation.rulesEngineDecision.get',
  STRUCTURE_PERMISSION,
  ROWS_PERMISSION,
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

/** A one-row decision table: the shape every scenario that only needs "a rule" is written in. */
interface RuleSpec {
  name: string;
  /** Authoring order: definitions are placed by ascending value, then by call order. */
  priority: number;
  isActive?: boolean;
  /** A matching rule flagged this way ends the collection; the collected rules still apply. */
  isStopsEvaluation?: boolean;
  entityType?: string;
  conditions?: { field: string; operator: string; value?: string; values?: string[] }[];
  actions?: { type: string; parameters?: Record<string, unknown>; sort?: number }[];
}

/** A decision table with keys instead of ids, so a scenario can name its columns and rows. */
interface TableSpec {
  entityType?: string;
  name: string;
  conditions?: { key: string; field: string; operator: string; allowedValues?: string[] }[];
  actions?: { key: string; type: string }[];
  rows: {
    key: string;
    isActive?: boolean;
    isStopsEvaluation?: boolean;
    /**
     * Condition column key → `value` (a string) or `values` (a list, for a `LIST` operator); action
     * column key → parameters. An absent key is an absent cell.
     */
    cells: Record<string, string | string[] | Record<string, unknown> | null>;
  }[];
}

interface SavePayload {
  id: string;
  entityId: string;
  name: string;
  columns: Row[];
  rows: { id: string; isActive: boolean; isStopsEvaluation: boolean; cells: Row[] }[];
}

interface Table {
  payload: SavePayload;
  columnIds: Record<string, string>;
  rowIds: Record<string, string>;
}

interface AuthoredRule {
  definitionId: string;
  rowId: string;
  payload: SavePayload;
}

const SAVE_MUTATION = `
  mutation ($payload: AutomationSaveRulesEngineDefinitionInput!) {
    automationSaveRulesEngineDefinition(payload: $payload) {
      id
      entityId
      name
      sort
      columns {
        id
        kind
        sort
        fieldId
        operatorId
        actionTypeId
        allowedValues
      }
      rows {
        id
        sort
        isActive
        isStopsEvaluation
        cells {
          columnId
          value
          values
          parameters
        }
      }
    }
  }
`;

const REORDER_DEFINITIONS_MUTATION = `
  mutation ($payload: AutomationReorderRulesEngineDefinitionInput!) {
    automationReorderRulesEngineDefinition(payload: $payload)
  }
`;

const REORDER_ROWS_MUTATION = `
  mutation ($payload: AutomationReorderRulesEngineDefinitionRowInput!) {
    automationReorderRulesEngineDefinitionRow(payload: $payload)
  }
`;

const DELETE_DEFINITION_MUTATION = `
  mutation ($id: ID!) {
    automationDeleteRulesEngineDefinitionById(id: $id) {
      id
    }
  }
`;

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
  let structureOnlyToken: string;
  let rowsOnlyToken: string;
  let noPermissionToken: string;

  const accountIds: string[] = [];
  /** Definitions authored through `authorRule`, in call order: the input of the priority placement. */
  const authored: { entityType: string; definitionId: string; priority: number }[] = [];

  const stateIds: Record<string, string> = {};
  const itemIds: string[] = [];

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const count = async (query: ReturnType<typeof sql>): Promise<number> =>
    Number((await rows(query))[0].n);

  /** `bearer` undefined sends no Authorization header: the anonymous caller. */
  function graphqlAs(
    bearer: string | undefined,
    query: string,
    variables?: Record<string, unknown>,
  ) {
    const call = request(app.getHttpServer()).post('/graphql');

    if (bearer) {
      call.set('Authorization', `Bearer ${bearer}`);
    }

    return call.set('Content-Type', 'application/json').send({ query, variables });
  }

  const graphql = (query: string, variables?: Record<string, unknown>) =>
    graphqlAs(token, query, variables);

  const restAs = (
    bearer: string | undefined,
    method: 'post' | 'put' | 'delete',
    path: string,
    body?: object,
  ) => {
    const call = request(app.getHttpServer())[method](path);

    if (bearer) {
      call.set('Authorization', `Bearer ${bearer}`);
    }

    return body ? call.send(body) : call;
  };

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
    for (const code of ['EXISTS', 'NOT_EXISTS', 'EQUALS', 'NOT_EQUALS', 'IN', 'NOT_IN']) {
      registryState.operators.delete(code);
    }

    await moduleRef
      .get(AutomationRulesEngineBuiltInOperatorsRegistration, { strict: false })
      .onApplicationBootstrap();
    await moduleRef.get(FixtureRulesEngineRegistration, { strict: false }).onApplicationBootstrap();
  };

  // ---- cleanup ---------------------------------------------------------------------------------

  /**
   * Every definition this suite named, plus every definition of the probe entity (the suite owns
   * it), with all it generated. Children first: each foreign key points at its parent.
   */
  const purgeRules = async () => {
    const owned = sql`SELECT d.id FROM automation_rules_engine_definition d
      LEFT JOIN automation_rules_engine_entity e ON e.id = d.entity_id
      WHERE d.name LIKE ${`${NAME_PREFIX}%`} OR e.entity_type = ${PROBE_ENTITY_TYPE}`;
    const ownedRules = sql`SELECT id FROM automation_rules_engine_rule
      WHERE definition_id IN (${owned})`;
    const ownedRows = sql`SELECT id FROM automation_rules_engine_definition_row
      WHERE definition_id IN (${owned})`;

    await db.execute(
      sql`DELETE FROM automation_rules_engine_action WHERE rule_id IN (${ownedRules})`,
    );
    await db.execute(
      sql`DELETE FROM automation_rules_engine_condition WHERE rule_id IN (${ownedRules})`,
    );
    await db.execute(
      sql`DELETE FROM automation_rules_engine_rule WHERE definition_id IN (${owned})`,
    );
    await db.execute(
      sql`DELETE FROM automation_rules_engine_definition_cell WHERE definition_row_id IN (${ownedRows})`,
    );
    await db.execute(
      sql`DELETE FROM automation_rules_engine_definition_row WHERE definition_id IN (${owned})`,
    );
    await db.execute(
      sql`DELETE FROM automation_rules_engine_definition_column WHERE definition_id IN (${owned})`,
    );
    await db.execute(sql`DELETE FROM automation_rules_engine_definition WHERE id IN (${owned})`);
    authored.length = 0;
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
    await db.execute(sql`DELETE FROM automation_rules_engine_decision WHERE entity_id IN
      (SELECT id FROM automation_rules_engine_entity WHERE entity_type = ${PROBE_ENTITY_TYPE})`);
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
    await db.execute(sql`DELETE FROM automation_rules_engine_decision WHERE item_id IN (${list})`);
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
    inSystemContext(() =>
      moduleRef
        .get(FixtureTransitionStatefulItemHandler, { strict: false })
        .main({ id, toStateId: stateIds[toCode] }, {}, { isAutomatic: true }),
    );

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

  /** Builds a save payload from a keyed table: ids are generated, array order is the stored order. */
  const buildTable = async (spec: TableSpec): Promise<Table> => {
    const entityType = spec.entityType ?? ENTITY_TYPE;
    const columnIds: Record<string, string> = {};
    const columns: Row[] = [];

    for (const condition of spec.conditions ?? []) {
      columnIds[condition.key] = randomUUID();
      columns.push({
        id: columnIds[condition.key],
        kind: 'CONDITION',
        fieldId: await fieldId(entityType, condition.field),
        operatorId: await operatorId(condition.operator),
        ...(condition.allowedValues ? { allowedValues: condition.allowedValues } : {}),
      });
    }

    for (const action of spec.actions ?? []) {
      columnIds[action.key] = randomUUID();
      columns.push({
        id: columnIds[action.key],
        kind: 'ACTION',
        actionTypeId: await actionTypeId(entityType, action.type),
      });
    }

    const actionKeys = new Set((spec.actions ?? []).map((action) => action.key));
    const rowIds: Record<string, string> = {};
    const tableRows = spec.rows.map((row) => {
      rowIds[row.key] = randomUUID();

      return {
        id: rowIds[row.key],
        isActive: row.isActive ?? true,
        isStopsEvaluation: row.isStopsEvaluation ?? false,
        cells: Object.entries(row.cells).map(([key, content]) =>
          actionKeys.has(key)
            ? { columnId: columnIds[key], parameters: content }
            : Array.isArray(content)
              ? { columnId: columnIds[key], values: content }
              : { columnId: columnIds[key], value: content },
        ),
      };
    });

    return {
      payload: {
        id: randomUUID(),
        entityId: await entityId(entityType),
        name: spec.name,
        columns,
        rows: tableRows,
      },
      columnIds,
      rowIds,
    };
  };

  const saveAs = (bearer: string | undefined, payload: SavePayload) =>
    graphqlAs(bearer, SAVE_MUTATION, { payload });

  /** Saves with the all-permissions account and expects success. */
  const saveOk = async (payload: SavePayload) => {
    const res = await saveAs(token, payload);

    expect(res.body.errors).toBeUndefined();

    return res.body.data!.automationSaveRulesEngineDefinition;
  };

  const saveTable = async (spec: TableSpec): Promise<Table> => {
    const table = await buildTable(spec);

    await saveOk(table.payload);

    return table;
  };

  /** Definition ids of an entity in their stored order. */
  const definitionIdsOf = async (entityType: string): Promise<string[]> =>
    (
      await rows(sql`SELECT d.id FROM automation_rules_engine_definition d
        JOIN automation_rules_engine_entity e ON e.id = d.entity_id
        WHERE e.entity_type = ${entityType} ORDER BY d.sort, d.row_id`)
    ).map((row) => row.id as string);

  /**
   * Places the definitions authored through `authorRule` by ascending authoring priority (then call
   * order), after any definition this suite did not author, through the real reorder API. The
   * engine derives the stored priorities from that order.
   */
  const placeAuthoredDefinitions = async (entityType: string) => {
    const stored = await definitionIdsOf(entityType);
    const mine = authored
      .filter((definition) => definition.entityType === entityType)
      .map((definition, order) => ({ ...definition, order }))
      .sort((first, second) => first.priority - second.priority || first.order - second.order)
      .map((definition) => definition.definitionId);
    const desired = [...stored.filter((id) => !mine.includes(id)), ...mine];

    if (desired.every((id, index) => id === stored[index])) {
      return;
    }

    const res = await graphql(REORDER_DEFINITIONS_MUTATION, {
      payload: { entityId: await entityId(entityType), definitionIds: desired },
    });

    expect(res.body.errors).toBeUndefined();
  };

  /**
   * Authors one rule the only way the API allows: a one-row definition (one condition column per
   * condition, one action column per action, ordered by `sort` then call order) saved through the
   * save mutation, then placed among the entity's definitions by `priority`.
   */
  const authorRule = async (spec: RuleSpec): Promise<AuthoredRule> => {
    const actions = (spec.actions ?? [])
      .map((action, index) => ({ action, index }))
      .sort(
        (first, second) =>
          (first.action.sort ?? 0) - (second.action.sort ?? 0) || first.index - second.index,
      );
    const cells: Record<string, string | string[] | Record<string, unknown> | null> = {};

    for (const [index, condition] of (spec.conditions ?? []).entries()) {
      cells[`condition-${index}`] = condition.values ?? condition.value ?? null;
    }

    for (const [position, { action }] of actions.entries()) {
      cells[`action-${position}`] = action.parameters ?? null;
    }

    const table = await buildTable({
      entityType: spec.entityType,
      name: ruleName(spec.name),
      conditions: (spec.conditions ?? []).map((condition, index) => ({
        key: `condition-${index}`,
        field: condition.field,
        operator: condition.operator,
      })),
      actions: actions.map(({ action }, position) => ({
        key: `action-${position}`,
        type: action.type,
      })),
      rows: [
        {
          key: 'row',
          isActive: spec.isActive,
          isStopsEvaluation: spec.isStopsEvaluation,
          cells,
        },
      ],
    });

    await saveOk(table.payload);
    authored.push({
      entityType: spec.entityType ?? ENTITY_TYPE,
      definitionId: table.payload.id,
      priority: spec.priority,
    });
    await placeAuthoredDefinitions(spec.entityType ?? ENTITY_TYPE);

    return { definitionId: table.payload.id, rowId: table.rowIds.row, payload: table.payload };
  };

  /** How many rows each level of a definition holds, as numbers (counts come back as text). */
  const footprint = async (definitionId: string) => {
    const ownRules = sql`SELECT id FROM automation_rules_engine_rule WHERE definition_id = ${definitionId}`;
    const ownRows = sql`SELECT id FROM automation_rules_engine_definition_row WHERE definition_id = ${definitionId}`;
    const result = (
      await rows(sql`SELECT
        (SELECT count(*) FROM automation_rules_engine_definition WHERE id = ${definitionId}) AS definitions,
        (SELECT count(*) FROM automation_rules_engine_definition_column WHERE definition_id = ${definitionId}) AS columns,
        (SELECT count(*) FROM automation_rules_engine_definition_row WHERE definition_id = ${definitionId}) AS rows,
        (SELECT count(*) FROM automation_rules_engine_definition_cell WHERE definition_row_id IN (${ownRows})) AS cells,
        (SELECT count(*) FROM automation_rules_engine_rule WHERE definition_id = ${definitionId}) AS rules,
        (SELECT count(*) FROM automation_rules_engine_condition WHERE rule_id IN (${ownRules})) AS conditions,
        (SELECT count(*) FROM automation_rules_engine_action WHERE rule_id IN (${ownRules})) AS actions`)
    )[0];

    return Object.fromEntries(Object.entries(result).map(([key, value]) => [key, Number(value)]));
  };

  const NOTHING = {
    definitions: 0,
    columns: 0,
    rows: 0,
    cells: 0,
    rules: 0,
    conditions: 0,
    actions: 0,
  };

  /** Stored priority of the rule of each row of an entity, by row id. */
  const prioritiesOf = async (entityType: string): Promise<Record<string, number>> =>
    Object.fromEntries(
      (
        await rows(sql`SELECT r.definition_row_id, r.priority FROM automation_rules_engine_rule r
          JOIN automation_rules_engine_entity e ON e.id = r.entity_id
          WHERE e.entity_type = ${entityType}`)
      ).map((row) => [row.definition_row_id as string, Number(row.priority)]),
    );

  const rulesOfDefinition = async (definitionId: string) =>
    rows(sql`SELECT id, name, priority, is_active, entity_id FROM automation_rules_engine_rule
      WHERE definition_id = ${definitionId} ORDER BY priority`);

  const evaluate = (
    item: { id: string },
    entityType = ENTITY_TYPE,
    options: RepositoryOptions = {},
    accountId: string | null = ACCOUNT_ID,
  ) => inSystemContext(() => evaluator.evaluate(entityType, item, options, { accountId }));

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
          parameters: [{ code: 'channel', label: 'Channel', type: 'TEXT', required: true }],
          execute: (context) =>
            writeChannel(context.item.id, context.parameters.channel as string, context.options),
        },
        {
          code: 'WRITE_CHANNEL_THEN_FAIL',
          label: 'Write channel then fail',
          parameters: [{ code: 'channel', label: 'Channel', type: 'TEXT', required: true }],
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

  // ---- accounts --------------------------------------------------------------------------------

  /** An active account holding exactly `permissions`, and a bearer token for it. */
  const createAccountToken = async (accountId: string, permissions: string[]): Promise<string> => {
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${accountId}, 'USER', ${`e2e-re-${accountId}@test.local`}, ${`e2e-re-${accountId}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);
    accountIds.push(accountId);

    return (await createAccessTokenFixture(db, jwtSigner, { accountId })).token;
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
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
    evaluator = moduleRef.get(AUTOMATION_RULES_ENGINE_EVALUATOR, { strict: false });
    registrar = moduleRef.get(AUTOMATION_RULES_ENGINE_REGISTRAR, { strict: false });
    registry = moduleRef.get(AutomationRulesEngineRegistryService, { strict: false });

    // A run that died halfway left rows behind: sweep them before the suite measures anything.
    await purgeRules();
    await purgeOwnCatalog();

    token = await createAccountToken(ACCOUNT_ID, PERMISSIONS);
    structureOnlyToken = await createAccountToken(randomUUID(), [STRUCTURE_PERMISSION]);
    rowsOnlyToken = await createAccountToken(randomUUID(), [ROWS_PERMISSION]);
    noPermissionToken = await createAccountToken(randomUUID(), ['automation.rulesEngineRule.get']);

    for (const state of await rows(
      sql`SELECT s.id, s.code FROM automation_state_machine_state s
        JOIN automation_state_machine_machine m ON m.id = s.machine_id
        WHERE m.entity_type = ${ENTITY_TYPE}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }

    await inSystemContext(() => registrar.registerEntity(probeDeclaration()));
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
    for (const accountId of accountIds) {
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${accountId}`);
    }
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

    it('registers the six built-in operators through the same path with their value kinds and value types', async () => {
      const operators = await rows(
        sql`SELECT code, value_kind, value_types FROM automation_rules_engine_operator
          WHERE code IN ('EXISTS', 'NOT_EXISTS', 'EQUALS', 'NOT_EQUALS', 'IN', 'NOT_IN')`,
      );

      expect(
        Object.fromEntries(operators.map((row) => [row.code as string, row.value_kind])),
      ).toEqual({
        EXISTS: 'NONE',
        NOT_EXISTS: 'NONE',
        EQUALS: 'SINGLE',
        NOT_EQUALS: 'SINGLE',
        IN: 'LIST',
        NOT_IN: 'LIST',
      });

      const nonBoolean = ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'];

      expect(
        Object.fromEntries(operators.map((row) => [row.code as string, row.value_types])),
      ).toEqual({
        EXISTS: nonBoolean,
        NOT_EXISTS: nonBoolean,
        EQUALS: [...nonBoolean, 'BOOLEAN'],
        NOT_EQUALS: [...nonBoolean, 'BOOLEAN'],
        IN: nonBoolean,
        NOT_IN: nonBoolean,
      });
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
        inSystemContext(() =>
          registrar.registerEntity({
            entityType,
            label: 'Untyped',
            fields: [{ code: 'CODE', label: 'Code', resolve: () => null } as never],
            actions: [],
          }),
        ),
      ).rejects.toThrow(new RegExp(`${entityType}.*"CODE".*value type`));

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });

    it('fails the boot naming the entity, the action and the parameter, on an options type without a resolver', async () => {
      const entityType = `E2eNoResolver${RUN_KEY}`;

      await expect(
        inSystemContext(() =>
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
        ),
      ).rejects.toThrow(new RegExp(`${entityType}.*"ASSOCIATE".*"partnerCode".*resolver`));

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });

    it('fails the boot for the same entity type registered twice in one process', async () => {
      await expect(
        inSystemContext(() => registrar.registerEntity(probeDeclaration())),
      ).rejects.toThrow(`"${PROBE_ENTITY_TYPE}" is already registered`);
    });

    it('fails the boot naming the entity and the code, before any write, on a duplicate field code', async () => {
      const entityType = `E2eDuplicateDeclaration${RUN_KEY}`;
      const resolve = () => null;

      await expect(
        inSystemContext(() =>
          registrar.registerEntity({
            entityType,
            label: 'Duplicate',
            fields: [
              { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve },
              { code: 'CODE', label: 'Code again', valueType: 'TEXT', resolve },
            ],
            actions: [],
          }),
        ),
      ).rejects.toThrow(`${entityType}`);

      expect(
        await count(sql`SELECT count(*) AS n FROM automation_rules_engine_entity
          WHERE entity_type = ${entityType}`),
      ).toBe(0);
    });

    it('rejects a consumer action that uses the reserved MOVE_TO_STATE code', async () => {
      const entityType = `E2eReservedAction${RUN_KEY}`;

      await expect(
        inSystemContext(() =>
          registrar.registerEntity({
            entityType,
            label: 'Reserved',
            fields: [],
            actions: [{ code: 'MOVE_TO_STATE', label: 'Mine', execute: async () => undefined }],
          }),
        ),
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

    it('rejects a client that sends a value type, a line flag, a value kind or parameters, and keeps what the code wrote', async () => {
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

      const lineField = await graphql(
        `
          mutation ($payload: AutomationUpdateRulesEngineFieldByIdInput!) {
            automationUpdateRulesEngineFieldById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: codeFieldId, isLine: true } },
      );
      const inOperatorId = (
        await rows(sql`SELECT id FROM automation_rules_engine_operator WHERE code = 'IN'`)
      )[0].id as string;
      const operator = await graphql(
        `
          mutation ($payload: AutomationUpdateRulesEngineOperatorByIdInput!) {
            automationUpdateRulesEngineOperatorById(payload: $payload) {
              id
            }
          }
        `,
        { payload: { id: inOperatorId, valueKind: 'SINGLE' } },
      );

      expect(field.body.errors?.[0]?.message).toContain('valueType');
      expect(actionType.body.errors?.[0]?.message).toContain('parameters');
      expect(lineField.body.errors?.[0]?.message).toContain('isLine');
      expect(operator.body.errors?.[0]?.message).toContain('valueKind');
      expect(
        (
          await rows(
            sql`SELECT value_type, is_line FROM automation_rules_engine_field WHERE id = ${codeFieldId}`,
          )
        )[0],
      ).toMatchObject({ value_type: 'TEXT', is_line: false });
      expect(
        (
          await rows(
            sql`SELECT value_kind FROM automation_rules_engine_operator WHERE id = ${inOperatorId}`,
          )
        )[0].value_kind,
      ).toBe('LIST');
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
      ).toEqual(expect.arrayContaining(['stateId:RECEIVED', 'stateId:READY']));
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
  // Decision tables through the API
  // =============================================================================================

  /** Rows that each carry one `COUNT_RUN` cell: enough to observe priorities, no side effects. */
  const probeTable = (name: string, rowKeys: string[]): TableSpec => ({
    entityType: PROBE_ENTITY_TYPE,
    name: ruleName(name),
    actions: [{ key: 'count', type: 'COUNT_RUN' }],
    rows: rowKeys.map((key) => ({ key, cells: { count: null } })),
  });

  /** One condition column and one parameterised action column on the probe entity. */
  const editableTable = (name: string): TableSpec => ({
    entityType: PROBE_ENTITY_TYPE,
    name: ruleName(name),
    conditions: [{ key: 'counted', field: 'COUNTED', operator: 'EQUALS' }],
    actions: [{ key: 'write', type: 'WRITE_CHANNEL' }],
    rows: [{ key: 'row', cells: { counted: 'a', write: { channel: 'one' } } }],
  });

  /** The save payload of `table` with its only row's condition value changed. */
  const withCellChanged = (table: Table, value: string): SavePayload => ({
    ...table.payload,
    rows: table.payload.rows.map((row) => ({
      ...row,
      cells: row.cells.map((cell) =>
        cell.columnId === table.columnIds.counted ? { ...cell, value } : cell,
      ),
    })),
  });

  /** The save payload of `table` with one more condition column that no cell fills. */
  const withColumnAdded = async (table: Table): Promise<SavePayload> => ({
    ...table.payload,
    columns: [
      ...table.payload.columns,
      {
        id: randomUUID(),
        kind: 'CONDITION',
        fieldId: await fieldId(PROBE_ENTITY_TYPE, 'STORED_CHANNEL'),
        operatorId: await operatorId('EXISTS'),
      },
    ],
  });

  const conditionValuesOf = async (definitionId: string) =>
    (
      await rows(sql`SELECT c.value FROM automation_rules_engine_condition c
        JOIN automation_rules_engine_rule r ON r.id = c.rule_id
        WHERE r.definition_id = ${definitionId}`)
    ).map((row) => row.value);

  const definitionNameOf = async (definitionId: string) =>
    (
      await rows(
        sql`SELECT name FROM automation_rules_engine_definition WHERE id = ${definitionId}`,
      )
    )[0]?.name;

  describe('authoring through the save API', () => {
    it('saves a definition and the next evaluation uses the rule it generated', async () => {
      const item = await newItem();

      await authorRule({
        name: 'api-configured',
        priority: 10,
        conditions: [{ field: 'CODE', operator: 'EQUALS', value: item.code }],
        actions: [{ type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 1 }],
      });

      const rule = ruleOf(await evaluate(item), 'api-configured');

      expect(rule.isMatched).toBe(true);
      expect(rule.actions).toHaveLength(1);
      expect(rule.actions[0]).toMatchObject({
        actionTypeCode: 'FORWARD',
        status: 'succeeded',
        parameters: { recipients: RECIPIENTS },
      });
    });

    it('saves over REST and returns the definition with its columns, rows and cells', async () => {
      const table = await buildTable(editableTable('rest-save'));

      const res = await restAs(
        token,
        'post',
        '/automation/rules-engine-definition/save',
        table.payload,
      ).expect(201);

      expect(res.body).toMatchObject({ id: table.payload.id, name: ruleName('rest-save') });
      expect(res.body.columns).toHaveLength(2);
      expect(res.body.rows).toHaveLength(1);
      expect(res.body.rows[0].cells).toHaveLength(2);
      expect(await footprint(table.payload.id)).toMatchObject({
        rules: 1,
        conditions: 1,
        actions: 1,
      });
    });

    it('generates one rule per row with its conditions, its actions in column order and its active flag', async () => {
      const table = await saveTable({
        entityType: PROBE_ENTITY_TYPE,
        name: ruleName('mapping'),
        conditions: [
          { key: 'counted', field: 'COUNTED', operator: 'EQUALS' },
          { key: 'stored', field: 'STORED_CHANNEL', operator: 'EXISTS' },
        ],
        actions: [
          { key: 'read', type: 'READ_CHANNEL' },
          { key: 'write', type: 'WRITE_CHANNEL' },
        ],
        rows: [
          {
            key: 'full',
            cells: { counted: 'x', stored: null, read: null, write: { channel: 'c1' } },
          },
          // The cells of `counted` and `stored` are absent: "any value", so no condition at all.
          { key: 'actions-only', cells: { write: { channel: 'c2' } } },
          { key: 'off', isActive: false, cells: { counted: 'y' } },
        ],
      });

      const rules = await rulesOfDefinition(table.payload.id);
      const ruleOfRow = async (rowKey: string) =>
        (
          await rows(sql`SELECT id, name, is_active, entity_id FROM automation_rules_engine_rule
            WHERE definition_row_id = ${table.rowIds[rowKey]}`)
        )[0];
      const conditionsOfRow = async (rowKey: string) =>
        rows(sql`SELECT f.code AS field, o.code AS operator, c.value
          FROM automation_rules_engine_condition c
          JOIN automation_rules_engine_field f ON f.id = c.field_id
          JOIN automation_rules_engine_operator o ON o.id = c.operator_id
          WHERE c.rule_id = ${(await ruleOfRow(rowKey)).id as string}
          ORDER BY f.code`);
      const actionsOfRow = async (rowKey: string) =>
        rows(sql`SELECT t.code AS type, a.sort, a.parameters FROM automation_rules_engine_action a
          JOIN automation_rules_engine_action_type t ON t.id = a.action_type_id
          WHERE a.rule_id = ${(await ruleOfRow(rowKey)).id as string}
          ORDER BY a.sort`);

      expect(rules).toHaveLength(3);
      for (const rule of rules) {
        expect(rule).toMatchObject({
          name: ruleName('mapping'),
          entity_id: await entityId(PROBE_ENTITY_TYPE),
        });
      }
      expect(await conditionsOfRow('full')).toEqual([
        { field: 'COUNTED', operator: 'EQUALS', value: 'x' },
        { field: 'STORED_CHANNEL', operator: 'EXISTS', value: null },
      ]);
      expect(
        (await actionsOfRow('full')).map((action) => [action.type, Number(action.sort)]),
      ).toEqual([
        ['READ_CHANNEL', 0],
        ['WRITE_CHANNEL', 1],
      ]);
      expect(await conditionsOfRow('actions-only')).toEqual([]);
      expect((await actionsOfRow('actions-only')).map((action) => action.type)).toEqual([
        'WRITE_CHANNEL',
      ]);
      expect((await ruleOfRow('off')).is_active).toBe(false);
      expect(await conditionsOfRow('off')).toEqual([
        { field: 'COUNTED', operator: 'EQUALS', value: 'y' },
      ]);
    });

    it('keeps the rule of an edited row and replaces its conditions', async () => {
      const table = await saveTable(editableTable('edit-row'));
      const ruleIdBefore = (await rulesOfDefinition(table.payload.id))[0].id;

      await saveOk(withCellChanged(table, 'b'));

      const rules = await rulesOfDefinition(table.payload.id);

      expect(rules).toHaveLength(1);
      expect(rules[0].id).toBe(ruleIdBefore);
      expect(await conditionValuesOf(table.payload.id)).toEqual(['b']);
    });

    it('removes the rule of a removed row and the cells of a removed column', async () => {
      const table = await saveTable({
        ...editableTable('remove'),
        rows: [
          { key: 'keep', cells: { counted: 'a', write: { channel: 'one' } } },
          { key: 'drop', cells: { counted: 'b', write: { channel: 'two' } } },
        ],
      });

      await saveOk({
        ...table.payload,
        columns: table.payload.columns.filter((column) => column.id !== table.columnIds.counted),
        rows: table.payload.rows
          .filter((row) => row.id === table.rowIds.keep)
          .map((row) => ({
            ...row,
            cells: row.cells.filter((cell) => cell.columnId !== table.columnIds.counted),
          })),
      });

      expect(await footprint(table.payload.id)).toEqual({
        definitions: 1,
        columns: 1,
        rows: 1,
        cells: 1,
        rules: 1,
        conditions: 0,
        actions: 1,
      });
    });

    it('lets a client read a generated rule with its definition, row, conditions and actions', async () => {
      const rule = await authorRule({
        name: 'readable',
        priority: 1,
        conditions: [{ field: 'CODE', operator: 'EQUALS', value: 'x' }],
        actions: [{ type: 'FAIL' }],
      });

      const res = await restAs(token, 'post', '/automation/rules-engine-rules/get', {
        query: {
          where: { name: { eq: ruleName('readable') } },
          relations: { conditions: true, actions: true, definition: true, definitionRow: true },
        },
      }).expect(200);

      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({
        definitionId: rule.definitionId,
        definitionRowId: rule.rowId,
        definition: { id: rule.definitionId },
        definitionRow: { id: rule.rowId },
      });
      expect(res.body[0].conditions).toHaveLength(1);
      expect(res.body[0].actions).toHaveLength(1);
    });
  });

  describe('the stop flag of a row', () => {
    const readRuleByName = async (label: string) => {
      const res = await restAs(token, 'post', '/automation/rules-engine-rules/get', {
        query: { where: { name: { eq: ruleName(label) } } },
      }).expect(200);

      return res.body as { id: string; isStopsEvaluation: boolean; definitionRowId: string }[];
    };

    it('generates a rule that carries the flag of its row and follows a later edit of the row', async () => {
      const flagged = await authorRule({ name: 'flag-on', priority: 1, isStopsEvaluation: true });
      await authorRule({ name: 'flag-off', priority: 2 });

      const [flaggedRule] = await readRuleByName('flag-on');
      const [unflaggedRule] = await readRuleByName('flag-off');

      expect(flaggedRule).toMatchObject({
        definitionRowId: flagged.rowId,
        isStopsEvaluation: true,
      });
      expect(unflaggedRule.isStopsEvaluation).toBe(false);

      const saved = await saveOk({
        ...flagged.payload,
        rows: flagged.payload.rows.map((row) => ({ ...row, isStopsEvaluation: false })),
      });

      expect(saved.rows[0].isStopsEvaluation).toBe(false);

      const [clearedRule] = await readRuleByName('flag-on');

      expect(clearedRule).toMatchObject({ id: flaggedRule.id, isStopsEvaluation: false });
    });
  });

  describe('save-time guards', () => {
    const expectRejected = async (payload: SavePayload, key: string) => {
      const res = await saveAs(token, payload);

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: `automation.error.${key}`,
      });
      expect(await footprint(payload.id)).toEqual(NOTHING);
    };

    it('rejects a column on a field of another entity', async () => {
      const table = await buildTable({
        name: ruleName('guard-foreign-field'),
        conditions: [{ key: 'c', field: 'CODE', operator: 'EXISTS' }],
        rows: [{ key: 'r', cells: {} }],
      });
      table.payload.columns[0].fieldId = await fieldId(PROBE_ENTITY_TYPE, 'COUNTED');

      await expectRejected(table.payload, 'rulesEngineDefinitionColumnTargetUnknown');
    });

    it('rejects an action column whose type belongs to another entity', async () => {
      const table = await buildTable({
        name: ruleName('guard-foreign-action'),
        actions: [{ key: 'a', type: 'FAIL' }],
        rows: [{ key: 'r', cells: { a: null } }],
      });
      table.payload.columns[0].actionTypeId = await actionTypeId(PROBE_ENTITY_TYPE, 'READ_CHANNEL');

      await expectRejected(table.payload, 'rulesEngineDefinitionColumnTargetUnknown');
    });

    it('rejects an operator that takes a value filled without one', async () => {
      const table = await buildTable({
        name: ruleName('guard-missing-value'),
        conditions: [{ key: 'c', field: 'CODE', operator: 'EQUALS' }],
        rows: [{ key: 'r', cells: { c: null } }],
      });

      await expectRejected(table.payload, 'rulesEngineConditionValueRequired');
    });

    it('rejects an operator that takes no value filled with one', async () => {
      const table = await buildTable({
        name: ruleName('guard-superfluous-value'),
        conditions: [{ key: 'c', field: 'CHANNEL', operator: 'EXISTS' }],
        rows: [{ key: 'r', cells: { c: 'x' } }],
      });

      await expectRejected(table.payload, 'rulesEngineConditionValueForbidden');
    });

    it('rejects a LIST operator filled with an empty values list and persists nothing', async () => {
      const table = await buildTable({
        name: ruleName('guard-empty-values'),
        conditions: [{ key: 'c', field: 'CODE', operator: 'IN' }],
        rows: [{ key: 'r', cells: { c: [] } }],
      });

      await expectRejected(table.payload, 'rulesEngineConditionValuesRequired');
    });

    it('rejects a LIST operator filled with a single value instead of values', async () => {
      const table = await buildTable({
        name: ruleName('guard-value-on-list'),
        conditions: [{ key: 'c', field: 'CODE', operator: 'IN' }],
        rows: [{ key: 'r', cells: { c: 'A-1' } }],
      });

      await expectRejected(table.payload, 'rulesEngineConditionValuesRequired');
    });

    it('rejects a value outside the allowed values of its column', async () => {
      const table = await buildTable({
        name: ruleName('guard-allowed-values'),
        conditions: [{ key: 'c', field: 'CHANNEL', operator: 'EQUALS', allowedValues: ['1', '2'] }],
        rows: [{ key: 'r', cells: { c: '3' } }],
      });

      await expectRejected(table.payload, 'rulesEngineDefinitionValueNotAllowed');
    });

    it('rejects a condition value that is not an option of an OPTIONS field', async () => {
      const table = await buildTable({
        name: ruleName('guard-unknown-state'),
        conditions: [{ key: 'c', field: 'STATE', operator: 'EQUALS' }],
        rows: [{ key: 'r', cells: { c: 'NOT_A_STATE' } }],
      });

      await expectRejected(table.payload, 'rulesEngineDefinitionValueUnknownOption');
    });

    it.each([
      [
        'an invalid email',
        'FORWARD',
        { recipients: ['1@contoso.com', 'not-an-email'] },
        'ParameterInvalid',
      ],
      ['a text where a number is expected', 'HOLD', { days: 'three' }, 'ParameterInvalid'],
      ['a missing required parameter', 'HOLD', {}, 'ParameterRequired'],
      ['an unknown parameter', 'HOLD', { days: 1, extra: true }, 'ParameterUnknown'],
      [
        'an unknown reference code',
        'ASSOCIATE_PARTNER',
        { partnerCode: 'P-404' },
        'ParameterUnknownOption',
      ],
      [
        'an unknown state code',
        'MOVE_TO_STATE',
        { stateCode: 'stateId:NOT_A_STATE' },
        'ParameterUnknownOption',
      ],
    ])('rejects %s in an action cell', async (_name, type, parameters, key) => {
      const table = await buildTable({
        name: ruleName('guard-parameters'),
        actions: [{ key: 'a', type }],
        rows: [{ key: 'r', cells: { a: parameters } }],
      });

      await expectRejected(table.payload, `rulesEngineDefinition${key}`);
    });

    it('rejects a save that moves a stored definition to another entity and changes nothing', async () => {
      const table = await saveTable(editableTable('guard-entity'));
      const res = await saveAs(token, {
        ...table.payload,
        entityId: await entityId(ENTITY_TYPE),
        name: ruleName('guard-entity-moved'),
      });

      expect(originalErrorOf(res.body)).toMatchObject({
        statusCode: 400,
        translation: 'automation.error.rulesEngineDefinitionEntityChanged',
      });
      expect(await definitionNameOf(table.payload.id)).toBe(ruleName('guard-entity'));
    });

    it('persists nothing when the write fails halfway', async () => {
      const existing = await saveTable(probeTable('atomic-existing', ['kept']));
      const footprintBefore = await footprint(existing.payload.id);
      const prioritiesBefore = await prioritiesOf(PROBE_ENTITY_TYPE);
      const failing = await buildTable(probeTable('atomic-failing', ['one', 'two', 'three']));

      // Validation never looks at other definitions, so the third row reuses the id of a row that
      // another definition stores: its insert violates the primary key after the definition, the
      // column and the first two rows were written inside the transaction.
      failing.payload.rows[2].id = existing.rowIds.kept;

      const res = await saveAs(token, failing.payload);

      expect(res.body.errors).toBeDefined();
      expect(await footprint(failing.payload.id)).toEqual(NOTHING);
      expect(await footprint(existing.payload.id)).toEqual(footprintBefore);
      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual(prioritiesBefore);
    });
  });

  describe('stop flag at the GraphQL boundary', () => {
    it('rejects a save whose row omits isStopsEvaluation and writes nothing', async () => {
      const table = await buildTable(probeTable('flag-omitted', ['only']));
      const rowWithoutFlag = (({ isStopsEvaluation: _flag, ...rest }) => rest)(
        table.payload.rows[0],
      );

      const res = await saveAs(token, {
        ...table.payload,
        rows: [rowWithoutFlag],
      } as unknown as SavePayload);

      expect(res.body.data).toBeUndefined();
      expect(res.body.errors?.[0]?.message).toContain('isStopsEvaluation');
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });
  });

  describe('priority and order', () => {
    it('derives priorities in two levels, in steps of 10, renumbering the whole entity', async () => {
      const first = await saveTable(probeTable('levels-1', ['a', 'b']));
      const second = await saveTable(probeTable('levels-2', ['c']));

      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual({
        [first.rowIds.a]: 10,
        [first.rowIds.b]: 20,
        [second.rowIds.c]: 30,
      });

      const extra = randomUUID();
      await saveOk({
        ...first.payload,
        rows: [
          ...first.payload.rows,
          {
            id: extra,
            isActive: true,
            isStopsEvaluation: false,
            cells: [{ columnId: first.columnIds.count, parameters: null }],
          },
        ],
      });

      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual({
        [first.rowIds.a]: 10,
        [first.rowIds.b]: 20,
        [extra]: 30,
        [second.rowIds.c]: 40,
      });
    });

    it('keeps the definitions of equal authoring priority in call order and never leaves a tie', async () => {
      const first = await authorRule({ name: 'z-created-first', priority: 10 });
      const second = await authorRule({ name: 'a-created-second', priority: 10 });

      const priorities = await prioritiesOf(ENTITY_TYPE);

      expect(priorities[first.rowId]).toBeLessThan(priorities[second.rowId]);
      expect(orderOf(await evaluate(await newItem()))).toEqual([
        'z-created-first',
        'a-created-second',
      ]);
    });

    it('leaves the priorities of another entity alone', async () => {
      const other = await authorRule({ name: 'other-entity', priority: 1 });
      const before = (await rulesOfDefinition(other.definitionId))[0].priority;

      await saveTable(probeTable('priority-isolation', ['a']));

      expect((await rulesOfDefinition(other.definitionId))[0].priority).toBe(before);
    });

    it('reorders the definitions of an entity atomically over GraphQL', async () => {
      const first = await saveTable(probeTable('reorder-1', ['a', 'b']));
      const second = await saveTable(probeTable('reorder-2', ['c']));

      const res = await graphql(REORDER_DEFINITIONS_MUTATION, {
        payload: {
          entityId: await entityId(PROBE_ENTITY_TYPE),
          definitionIds: [second.payload.id, first.payload.id],
        },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data!.automationReorderRulesEngineDefinition).toBe(true);
      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual({
        [second.rowIds.c]: 10,
        [first.rowIds.a]: 20,
        [first.rowIds.b]: 30,
      });
    });

    it('reorders the rows of a definition atomically over REST', async () => {
      const table = await saveTable(probeTable('reorder-rows', ['a', 'b', 'c']));

      await restAs(token, 'post', '/automation/rules-engine-definition-row/reorder', {
        definitionId: table.payload.id,
        rowIds: [table.rowIds.c, table.rowIds.a, table.rowIds.b],
      }).expect(201);

      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual({
        [table.rowIds.c]: 10,
        [table.rowIds.a]: 20,
        [table.rowIds.b]: 30,
      });
    });

    it('reorders the rows over GraphQL and the definitions over REST', async () => {
      const first = await saveTable(probeTable('mixed-1', ['a', 'b']));
      const second = await saveTable(probeTable('mixed-2', ['c']));

      const rowsRes = await graphql(REORDER_ROWS_MUTATION, {
        payload: { definitionId: first.payload.id, rowIds: [first.rowIds.b, first.rowIds.a] },
      });
      expect(rowsRes.body.errors).toBeUndefined();
      expect(rowsRes.body.data!.automationReorderRulesEngineDefinitionRow).toBe(true);

      await restAs(token, 'post', '/automation/rules-engine-definition/reorder', {
        entityId: await entityId(PROBE_ENTITY_TYPE),
        definitionIds: [second.payload.id, first.payload.id],
      }).expect(201);

      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual({
        [second.rowIds.c]: 10,
        [first.rowIds.b]: 20,
        [first.rowIds.a]: 30,
      });
    });

    describe('a list that is not exactly the current set', () => {
      const reorderFixtures = async () => {
        const first = await saveTable(probeTable('invalid-1', ['a', 'b']));
        const second = await saveTable(probeTable('invalid-2', ['c']));

        return { first, second, prioritiesBefore: await prioritiesOf(PROBE_ENTITY_TYPE) };
      };

      it.each([
        ['misses a definition', (ids: string[]) => ids.slice(0, 1)],
        ['repeats a definition', (ids: string[]) => [ids[0], ids[0]]],
        ['names a foreign definition', (ids: string[]) => [...ids, randomUUID()]],
      ])('rejects a definition list that %s and changes nothing', async (_name, mutate) => {
        const { first, second, prioritiesBefore } = await reorderFixtures();

        const res = await graphql(REORDER_DEFINITIONS_MUTATION, {
          payload: {
            entityId: await entityId(PROBE_ENTITY_TYPE),
            definitionIds: mutate([first.payload.id, second.payload.id]),
          },
        });

        expect(originalErrorOf(res.body)).toMatchObject({
          statusCode: 400,
          translation: 'automation.error.rulesEngineReorderListInvalid',
        });
        expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual(prioritiesBefore);
      });

      it.each([
        ['misses a row', (ids: string[]) => ids.slice(0, 1)],
        ['repeats a row', (ids: string[]) => [ids[0], ids[0]]],
        ['names a foreign row', (ids: string[]) => [...ids, randomUUID()]],
      ])('rejects a row list that %s and changes nothing', async (_name, mutate) => {
        const { first, prioritiesBefore } = await reorderFixtures();

        const res = await graphql(REORDER_ROWS_MUTATION, {
          payload: {
            definitionId: first.payload.id,
            rowIds: mutate([first.rowIds.a, first.rowIds.b]),
          },
        });

        expect(originalErrorOf(res.body)).toMatchObject({
          statusCode: 400,
          translation: 'automation.error.rulesEngineReorderListInvalid',
        });
        expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual(prioritiesBefore);
      });
    });
  });

  describe('deleting a definition', () => {
    it('deletes its columns, rows, cells and rules and renumbers the entity', async () => {
      const first = await saveTable({
        ...editableTable('delete-1'),
        rows: [
          { key: 'a', cells: { counted: 'a', write: { channel: 'one' } } },
          { key: 'b', cells: { counted: 'b', write: { channel: 'two' } } },
        ],
      });
      const second = await saveTable(probeTable('delete-2', ['c']));

      expect(await footprint(first.payload.id)).toMatchObject({
        columns: 2,
        rows: 2,
        cells: 4,
        rules: 2,
        conditions: 2,
        actions: 2,
      });

      const res = await graphql(DELETE_DEFINITION_MUTATION, { id: first.payload.id });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data!.automationDeleteRulesEngineDefinitionById.id).toBe(first.payload.id);
      expect(await footprint(first.payload.id)).toEqual(NOTHING);
      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual({ [second.rowIds.c]: 10 });
    });

    it('deletes over REST', async () => {
      const table = await saveTable(editableTable('delete-rest'));

      await restAs(
        token,
        'delete',
        `/automation/rules-engine-definition/delete/${table.payload.id}`,
      ).expect(200);

      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });
  });

  // =============================================================================================
  // Authentication and authorization
  // =============================================================================================

  describe('authentication and authorization', () => {
    // The save handler throws a ForbiddenException of the same status and body shape as the guard,
    // so a status check cannot tell who rejected. The guard's message lists the permissions declared
    // in `@Auth`; the save handler's lists only the MISSING parts. Reorder and delete have no
    // permission check of their own, so a 403 there can only come from the guard.
    const guardMessage = (...permissions: string[]) =>
      `Forbidden resource, requires the following permissions ${permissions.join(', ')}`;

    const expectGuardRejection = (res: { status: number; body: Row }, message: string) => {
      expect(res.status).toBe(403);
      expect(res.body).toEqual({ statusCode: 403, message, error: 'Forbidden' });
    };

    // For reorder and delete only: no handler check exists there, so the status alone is the guard's.
    const guardRejection = (res: { status: number; body: Row }) => {
      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ statusCode: 403, error: 'Forbidden' });
    };

    const expectGuardGraphqlRejection = (body: GraphqlBody, message: string) => {
      expect(originalErrorOf(body)).toEqual({ statusCode: 403, message, error: 'Forbidden' });
    };

    it('answers 401 to an anonymous caller on every operation, over REST', async () => {
      const table = await buildTable(editableTable('anonymous'));

      await restAs(
        undefined,
        'post',
        '/automation/rules-engine-definition/save',
        table.payload,
      ).expect(401);
      await restAs(undefined, 'post', '/automation/rules-engine-definition/reorder', {
        entityId: table.payload.entityId,
        definitionIds: [],
      }).expect(401);
      await restAs(undefined, 'post', '/automation/rules-engine-definition-row/reorder', {
        definitionId: table.payload.id,
        rowIds: [],
      }).expect(401);
      await restAs(
        undefined,
        'delete',
        `/automation/rules-engine-definition/delete/${table.payload.id}`,
      ).expect(401);
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });

    it('answers 401 to an anonymous caller on every operation, over GraphQL', async () => {
      const table = await buildTable(editableTable('anonymous-graphql'));

      for (const [query, variables] of [
        [SAVE_MUTATION, { payload: table.payload }],
        [
          REORDER_DEFINITIONS_MUTATION,
          { payload: { entityId: table.payload.entityId, definitionIds: [] } },
        ],
        [REORDER_ROWS_MUTATION, { payload: { definitionId: table.payload.id, rowIds: [] } }],
        [DELETE_DEFINITION_MUTATION, { id: table.payload.id }],
      ] as const) {
        const res = await graphqlAs(undefined, query, variables);

        expect(originalErrorOf(res.body)).toMatchObject({ statusCode: 401 });
      }
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });

    it('rejects an account with neither definition permission at the guard', async () => {
      const table = await buildTable(editableTable('no-permission'));
      const reorderDefinitions = {
        entityId: table.payload.entityId,
        definitionIds: [],
      };
      const reorderRows = { definitionId: table.payload.id, rowIds: [] };
      const definitionMessage = guardMessage(STRUCTURE_PERMISSION);
      const rowsMessage = guardMessage(ROWS_PERMISSION);

      expectGuardRejection(
        await restAs(
          noPermissionToken,
          'post',
          '/automation/rules-engine-definition/reorder',
          reorderDefinitions,
        ),
        definitionMessage,
      );
      expectGuardRejection(
        await restAs(
          noPermissionToken,
          'post',
          '/automation/rules-engine-definition-row/reorder',
          reorderRows,
        ),
        rowsMessage,
      );
      expectGuardRejection(
        await restAs(
          noPermissionToken,
          'delete',
          `/automation/rules-engine-definition/delete/${table.payload.id}`,
        ),
        definitionMessage,
      );
      expectGuardGraphqlRejection(
        (
          await graphqlAs(noPermissionToken, REORDER_DEFINITIONS_MUTATION, {
            payload: reorderDefinitions,
          })
        ).body,
        definitionMessage,
      );
      expectGuardGraphqlRejection(
        (await graphqlAs(noPermissionToken, REORDER_ROWS_MUTATION, { payload: reorderRows })).body,
        rowsMessage,
      );
      expectGuardGraphqlRejection(
        (await graphqlAs(noPermissionToken, DELETE_DEFINITION_MUTATION, { id: table.payload.id }))
          .body,
        definitionMessage,
      );
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });

    it('rejects a save from an account with neither definition permission at the guard', async () => {
      // No rows: the handler would list only the structure permission, the guard lists both.
      const table = await buildTable({ ...editableTable('no-permission-save'), rows: [] });
      const message = guardMessage(STRUCTURE_PERMISSION, ROWS_PERMISSION);

      expectGuardRejection(
        await restAs(
          noPermissionToken,
          'post',
          '/automation/rules-engine-definition/save',
          table.payload,
        ),
        message,
      );
      expectGuardGraphqlRejection((await saveAs(noPermissionToken, table.payload)).body, message);
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });

    it('lets an account holding only the rows permission change a cell', async () => {
      const table = await saveTable(editableTable('rows-only-cell'));

      const res = await saveAs(rowsOnlyToken, withCellChanged(table, 'b'));

      expect(res.body.errors).toBeUndefined();
      expect(await conditionValuesOf(table.payload.id)).toEqual(['b']);
    });

    it('rejects, with a 403 from the handler, an account holding only the rows permission that adds a column', async () => {
      const table = await saveTable(editableTable('rows-only-column'));
      const payload = await withColumnAdded(table);
      const before = await footprint(table.payload.id);

      const rest = await restAs(
        rowsOnlyToken,
        'post',
        '/automation/rules-engine-definition/save',
        payload,
      );
      const graphqlRes = await saveAs(rowsOnlyToken, payload);

      expect(rest.status).toBe(403);
      expect(rest.body).toMatchObject({ statusCode: 403, error: 'Forbidden' });
      expect(rest.body.message).toContain(STRUCTURE_PERMISSION);
      expect(originalErrorOf(graphqlRes.body)).toMatchObject({ statusCode: 403 });
      expect(await footprint(table.payload.id)).toEqual(before);
    });

    it('rejects, with a 403 from the handler, an account holding only the structure permission that changes a cell', async () => {
      const table = await saveTable(editableTable('structure-only-cell'));

      const rest = await restAs(
        structureOnlyToken,
        'post',
        '/automation/rules-engine-definition/save',
        withCellChanged(table, 'b'),
      );

      expect(rest.status).toBe(403);
      expect(rest.body).toMatchObject({ statusCode: 403, error: 'Forbidden' });
      expect(rest.body.message).toContain(ROWS_PERMISSION);
      expect(await conditionValuesOf(table.payload.id)).toEqual(['a']);
    });

    it('rejects, with a 403 from the handler, an account holding only the structure permission that toggles the stop flag of a row', async () => {
      const table = await saveTable(editableTable('structure-only-flag'));
      const toggled: SavePayload = {
        ...table.payload,
        rows: table.payload.rows.map((row) => ({ ...row, isStopsEvaluation: true })),
      };
      const storedFlags = async () =>
        rows(sql`SELECT r.is_stops_evaluation AS row_flag, u.is_stops_evaluation AS rule_flag
          FROM automation_rules_engine_definition_row r
          JOIN automation_rules_engine_rule u ON u.definition_row_id = r.id
          WHERE r.definition_id = ${table.payload.id}`);

      const rest = await restAs(
        structureOnlyToken,
        'post',
        '/automation/rules-engine-definition/save',
        toggled,
      );
      const graphqlRes = await saveAs(structureOnlyToken, toggled);

      expect(rest.status).toBe(403);
      expect(rest.body).toMatchObject({ statusCode: 403, error: 'Forbidden' });
      expect(rest.body.message).toContain(ROWS_PERMISSION);
      expect(originalErrorOf(graphqlRes.body)).toMatchObject({ statusCode: 403 });
      expect(await storedFlags()).toEqual([{ row_flag: false, rule_flag: false }]);

      // The rows permission is the one that owns the flag.
      const accepted = await saveAs(rowsOnlyToken, toggled);

      expect(accepted.body.errors).toBeUndefined();
      expect(await storedFlags()).toEqual([{ row_flag: true, rule_flag: true }]);
    });

    it('lets an account holding only the structure permission rename a definition and create an empty one', async () => {
      const table = await saveTable(editableTable('structure-only-rename'));

      const renamed = await saveAs(structureOnlyToken, {
        ...table.payload,
        name: ruleName('structure-only-renamed'),
      });
      const empty = await buildTable({ ...editableTable('structure-only-empty'), rows: [] });
      const created = await saveAs(structureOnlyToken, empty.payload);

      expect(renamed.body.errors).toBeUndefined();
      expect(created.body.errors).toBeUndefined();
      expect(await definitionNameOf(table.payload.id)).toBe(ruleName('structure-only-renamed'));
      expect(await footprint(empty.payload.id)).toMatchObject({
        definitions: 1,
        columns: 2,
        rows: 0,
      });
    });

    it('requires both permissions to create a definition that already carries rows', async () => {
      const table = await buildTable(editableTable('structure-only-new-rows'));

      const rest = await restAs(
        structureOnlyToken,
        'post',
        '/automation/rules-engine-definition/save',
        table.payload,
      );

      expect(rest.status).toBe(403);
      expect(rest.body.message).toContain(ROWS_PERMISSION);
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });

    it('requires the structure permission to reorder the definitions of an entity', async () => {
      const first = await saveTable(probeTable('perm-order-1', ['a']));
      const second = await saveTable(probeTable('perm-order-2', ['b']));
      const prioritiesBefore = await prioritiesOf(PROBE_ENTITY_TYPE);
      const payload = {
        entityId: await entityId(PROBE_ENTITY_TYPE),
        definitionIds: [second.payload.id, first.payload.id],
      };

      guardRejection(
        await restAs(rowsOnlyToken, 'post', '/automation/rules-engine-definition/reorder', payload),
      );
      expect(
        originalErrorOf(
          (await graphqlAs(rowsOnlyToken, REORDER_DEFINITIONS_MUTATION, { payload })).body,
        ),
      ).toMatchObject({ statusCode: 403 });
      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual(prioritiesBefore);

      await restAs(
        structureOnlyToken,
        'post',
        '/automation/rules-engine-definition/reorder',
        payload,
      ).expect(201);
      expect((await prioritiesOf(PROBE_ENTITY_TYPE))[second.rowIds.b]).toBe(10);
    });

    it('requires the rows permission to reorder the rows of a definition', async () => {
      const table = await saveTable(probeTable('perm-order-rows', ['a', 'b']));
      const prioritiesBefore = await prioritiesOf(PROBE_ENTITY_TYPE);
      const payload = {
        definitionId: table.payload.id,
        rowIds: [table.rowIds.b, table.rowIds.a],
      };

      guardRejection(
        await restAs(
          structureOnlyToken,
          'post',
          '/automation/rules-engine-definition-row/reorder',
          payload,
        ),
      );
      expect(
        originalErrorOf(
          (await graphqlAs(structureOnlyToken, REORDER_ROWS_MUTATION, { payload })).body,
        ),
      ).toMatchObject({ statusCode: 403 });
      expect(await prioritiesOf(PROBE_ENTITY_TYPE)).toEqual(prioritiesBefore);

      await restAs(
        rowsOnlyToken,
        'post',
        '/automation/rules-engine-definition-row/reorder',
        payload,
      ).expect(201);
      expect((await prioritiesOf(PROBE_ENTITY_TYPE))[table.rowIds.b]).toBe(10);
    });

    it('requires the structure permission to delete a definition', async () => {
      const table = await saveTable(editableTable('perm-delete'));
      const before = await footprint(table.payload.id);

      guardRejection(
        await restAs(
          rowsOnlyToken,
          'delete',
          `/automation/rules-engine-definition/delete/${table.payload.id}`,
        ),
      );
      expect(await footprint(table.payload.id)).toEqual(before);

      await restAs(
        structureOnlyToken,
        'delete',
        `/automation/rules-engine-definition/delete/${table.payload.id}`,
      ).expect(200);
      expect(await footprint(table.payload.id)).toEqual(NOTHING);
    });
  });

  // =============================================================================================
  // Rules, conditions and actions have no write operation
  // =============================================================================================

  describe('rules, conditions and actions are read-only through the API', () => {
    const MODULES: [string, string, string][] = [
      ['Rule', 'rules-engine-rule', 'rules-engine-rules'],
      ['Condition', 'rules-engine-condition', 'rules-engine-conditions'],
      ['Action', 'rules-engine-action', 'rules-engine-actions'],
    ];

    it.each(MODULES)('exposes no write operation on %s over GraphQL', async (module) => {
      for (const operation of [
        `automationCreateRulesEngine${module}(payload: {})`,
        `automationCreateRulesEngine${module}s(payload: [])`,
        `automationUpdateRulesEngine${module}ById(payload: {})`,
        `automationUpdateRulesEngine${module}s(payload: {})`,
        `automationUpsertRulesEngine${module}(payload: {})`,
        `automationDeleteRulesEngine${module}ById(id: "${randomUUID()}")`,
        `automationDeleteRulesEngine${module}s(query: {})`,
      ]) {
        const res = await graphql(`mutation { ${operation} { id } }`);

        expect(res.body.errors?.[0]?.message).toContain('Cannot query field');
      }
    });

    it.each(MODULES)(
      'exposes no write route on %s over REST',
      async (_module, singular, plural) => {
        const id = randomUUID();

        for (const [method, path] of [
          ['post', `/automation/${singular}/create`],
          ['post', `/automation/${plural}/create`],
          ['put', `/automation/${singular}/update`],
          ['put', `/automation/${plural}/update`],
          ['delete', `/automation/${singular}/delete/${id}`],
          ['delete', `/automation/${plural}/delete`],
        ] as const) {
          await restAs(token, method, path, {}).expect(404);
        }
      },
    );
  });

  // =============================================================================================
  // Evaluation
  // =============================================================================================

  describe('evaluation', () => {
    it('runs a rule end to end: a forward, a failing action, a move to READY', async () => {
      const item = await newItem();
      await authorRule({
        name: 'end-to-end',
        priority: 1,
        conditions: [{ field: 'CODE', operator: 'EQUALS', value: item.code }],
        actions: [
          { type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 1 },
          { type: 'FAIL', sort: 2 },
          { type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' }, sort: 3 },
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

    describe('decision record', () => {
      const decisionsOf = async (itemId: string) => {
        const res = await restAs(token, 'post', '/automation/rules-engine-decisions/get', {
          query: {
            where: { itemId: { eq: itemId } },
            order: [{ field: 'rowId', dir: 'asc' }],
            relations: { entity: true },
          },
        }).expect(200);

        return res.body as {
          entity: { entityType: string };
          accountId: string | null;
          contentHash: string;
          facts: Record<string, unknown>;
          rules: {
            ruleName: string;
            isMatched: boolean;
            conditions: { fieldCode: string; outcome: string }[];
            actions: { actionTypeCode: string; status: string }[];
          }[];
        }[];
      };

      const endToEnd = async () => {
        const item = await newItem();
        const rule = await authorRule({
          name: 'recorded',
          priority: 1,
          conditions: [{ field: 'CODE', operator: 'EQUALS', value: item.code }],
          actions: [
            { type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 1 },
            { type: 'FAIL', sort: 2 },
          ],
        });

        return { item, rule };
      };

      it('records the facts, the evaluated rules and a 64-character content hash of an evaluation', async () => {
        const { item } = await endToEnd();

        await evaluate(item);

        const [decision, ...others] = await decisionsOf(item.id);
        const recorded = decision.rules.find((rule) => rule.ruleName === ruleName('recorded'));

        expect(others).toEqual([]);
        expect(decision.entity.entityType).toBe(ENTITY_TYPE);
        expect(decision.accountId).toBe(ACCOUNT_ID);
        expect(decision.facts.CODE).toBe(item.code);
        expect(recorded?.isMatched).toBe(true);
        expect(recorded?.conditions.map((condition) => condition.outcome)).toEqual(['held']);
        expect(recorded?.actions.map((action) => [action.actionTypeCode, action.status])).toEqual([
          ['FORWARD', 'succeeded'],
          ['FAIL', 'failed'],
        ]);
        expect(decision.contentHash).toMatch(/^[0-9a-f]{64}$/);
      });

      it('keeps the hash when a definition is saved again with the same content and changes it when an operand is edited', async () => {
        const { item, rule } = await endToEnd();

        await evaluate(item);
        const [recordedBefore] = await decisionsOf(item.id);
        await saveOk(rule.payload);
        await evaluate(item);

        const edited = {
          ...rule.payload,
          rows: rule.payload.rows.map((row) => ({
            ...row,
            cells: row.cells.map((cell) =>
              cell.value === item.code ? { ...cell, value: `${item.code}-edited` } : cell,
            ),
          })),
        };

        await saveOk(edited);
        await evaluate(item);

        const [first, resaved, afterEdit] = await decisionsOf(item.id);

        // The snapshot survives the edit: the first decision still holds what was true when it ran.
        expect(first.rules).toEqual(recordedBefore.rules);
        expect(first.facts).toEqual(recordedBefore.facts);
        expect(resaved.contentHash).toBe(first.contentHash);
        expect(afterEdit.contentHash).not.toBe(first.contentHash);
        expect(afterEdit.rules.find((r) => r.ruleName === ruleName('recorded'))?.isMatched).toBe(
          false,
        );
      });

      it('records a decision with no matched rule and a null account when the system acted', async () => {
        const item = await newItem();

        await evaluate(item, ENTITY_TYPE, {}, null);

        const [decision] = await decisionsOf(item.id);

        expect(decision.accountId).toBeNull();
        expect(
          decision.rules.some((rule) => rule.isMatched && rule.ruleName.startsWith(RUN_PREFIX)),
        ).toBe(false);
      });

      it('exposes no write operation on a decision over GraphQL or REST', async () => {
        const id = randomUUID();

        for (const operation of [
          `automationCreateRulesEngineDecision(payload: {})`,
          `automationCreateRulesEngineDecisions(payload: [])`,
          `automationUpdateRulesEngineDecisionById(payload: {})`,
          `automationUpsertRulesEngineDecision(payload: {})`,
          `automationDeleteRulesEngineDecisionById(id: "${id}")`,
        ]) {
          const res = await graphql(`mutation { ${operation} { id } }`);

          expect(res.body.errors?.[0]?.message).toContain('Cannot query field');
        }

        await restAs(token, 'post', '/automation/rules-engine-decision/create', {}).expect(404);
        await restAs(token, 'delete', `/automation/rules-engine-decision/delete/${id}`).expect(404);
      });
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
          await authorRule({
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
        const equals = ruleOf(result, 'equals-5').conditions[0];
        expect(equals).toMatchObject({ outcome: 'held' });
        expect(result.facts[equals.fieldCode]).toBe('5');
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

      it('saves an IN cell through a definition, persists its values and matches only a listed code', async () => {
        const listed = await newItem();
        const unlisted = await newItem();
        const table = await saveTable({
          name: ruleName('in-list'),
          conditions: [{ key: 'code', field: 'CODE', operator: 'IN' }],
          rows: [{ key: 'row', cells: { code: [listed.code, `${RUN_PREFIX}other`] } }],
        });

        const stored = await rows(
          sql`SELECT c.id, c.value, c.values FROM automation_rules_engine_condition c
            JOIN automation_rules_engine_rule r ON r.id = c.rule_id
            WHERE r.definition_id = ${table.payload.id}`,
        );

        expect(stored).toMatchObject([
          { value: null, values: [listed.code, `${RUN_PREFIX}other`] },
        ]);

        const read = await graphql(
          `
            query ($id: ID!) {
              automationFindRulesEngineConditionById(id: $id) {
                value
                values
              }
            }
          `,
          { id: stored[0].id },
        );

        expect(read.body.errors).toBeUndefined();
        expect(read.body.data.automationFindRulesEngineConditionById).toEqual({
          value: null,
          values: [listed.code, `${RUN_PREFIX}other`],
        });

        const listedResult = await evaluate(listed);
        const unlistedResult = await evaluate(unlisted);
        const matching = ruleOf(listedResult, 'in-list');
        const notMatching = ruleOf(unlistedResult, 'in-list');

        expect(matching.isMatched).toBe(true);
        expect(matching.conditions[0]).toMatchObject({ outcome: 'held' });
        expect(listedResult.facts[matching.conditions[0].fieldCode]).toBe(listed.code);
        expect(notMatching.isMatched).toBe(false);
        expect(notMatching.conditions[0]).toMatchObject({ outcome: 'not-held' });
        expect(unlistedResult.facts[notMatching.conditions[0].fieldCode]).toBe(unlisted.code);
      });

      it('applies a newly registered operator without any change to the evaluator', async () => {
        await inSystemContext(() =>
          registrar.registerOperator({
            code: 'STARTS_WITH',
            label: 'Starts with',
            valueKind: 'SINGLE',
            valueTypes: ['TEXT'],
            evaluate: (fact, { value }) => typeof fact === 'string' && fact.startsWith(value ?? ''),
          }),
        );
        const item = await newItem();
        await authorRule({
          name: 'starts-with',
          priority: 1,
          conditions: [{ field: 'CODE', operator: 'STARTS_WITH', value: RUN_PREFIX }],
        });
        await authorRule({
          name: 'starts-with-no',
          priority: 2,
          conditions: [{ field: 'CODE', operator: 'STARTS_WITH', value: 'zz-' }],
        });

        const result = await evaluate(item);

        expect(matchedLabels(result)).toEqual(['starts-with']);
        await expect(
          inSystemContext(() =>
            registrar.registerOperator({
              code: 'STARTS_WITH',
              label: 'Again',
              valueKind: 'SINGLE',
              valueTypes: ['TEXT'],
              evaluate: () => true,
            }),
          ),
        ).rejects.toThrow('"STARTS_WITH" is already registered');
      });
    });

    describe('order and step semantics', () => {
      it('runs every matching rule by ascending priority and skips the one that does not match', async () => {
        const item = await newItem();
        const matches = [{ field: 'CODE', operator: 'EQUALS', value: item.code }];
        await authorRule({ name: 'p20', priority: 20, conditions: matches });
        await authorRule({ name: 'p10', priority: 10, conditions: matches });
        await authorRule({
          name: 'p15-no',
          priority: 15,
          conditions: [{ field: 'CODE', operator: 'EQUALS', value: 'nope' }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['p10', 'p15-no', 'p20']);
        expect(matchedLabels(result)).toEqual(['p10', 'p20']);
        expect(ruleOf(result, 'p15-no').actions).toEqual([]);
      });

      it('runs definitions of equal authoring priority in call order, whatever the names say', async () => {
        const item = await newItem();
        await authorRule({ name: 'z-created-first', priority: 10 });
        await authorRule({ name: 'a-created-second', priority: 10 });

        expect(orderOf(await evaluate(item))).toEqual(['z-created-first', 'a-created-second']);
      });

      it('runs the actions of a rule by ascending sort, then creation order', async () => {
        const item = await newItem();
        await authorRule({
          name: 'action-order',
          priority: 1,
          actions: [
            { type: 'FAIL', sort: 2 },
            { type: 'FORWARD', parameters: { recipients: RECIPIENTS }, sort: 1 },
            { type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' }, sort: 2 },
          ],
        });

        const rule = ruleOf(await evaluate(item), 'action-order');

        expect(rule.actions.map((action) => action.actionTypeCode)).toEqual([
          'FORWARD',
          'FAIL',
          'MOVE_TO_STATE',
        ]);
      });

      it('does not let a later rule match on the effect of an earlier rule in the same evaluation, and matches it in the next', async () => {
        const item = await newItem();
        await authorRule({
          name: 'a-moves',
          priority: 1,
          conditions: [{ field: 'STATE', operator: 'EQUALS', value: 'RECEIVED' }],
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
        });
        await authorRule({
          name: 'b-sees-ready',
          priority: 2,
          conditions: [{ field: 'STATE', operator: 'EQUALS', value: 'READY' }],
          actions: [{ type: 'FAIL' }],
        });

        const first = await evaluate(item);

        expect(orderOf(first)).toEqual(['a-moves', 'b-sees-ready']);
        expect(ruleOf(first, 'a-moves').actions[0]).toMatchObject({ status: 'succeeded' });
        expect(ruleOf(first, 'b-sees-ready')).toMatchObject({ isMatched: false, actions: [] });
        expect(first.facts[ruleOf(first, 'b-sees-ready').conditions[0].fieldCode]).toBe('RECEIVED');
        expect(await stateCodeOf(item.id)).toBe('READY');

        const second = await evaluate(item);

        expect(ruleOf(second, 'b-sees-ready')).toMatchObject({ isMatched: true });
        expect(second.facts[ruleOf(second, 'b-sees-ready').conditions[0].fieldCode]).toBe('READY');
        expect(ruleOf(second, 'b-sees-ready').actions).toHaveLength(1);
      });

      it('does not evaluate an earlier rule again after a later rule moved the item', async () => {
        const item = await newItem();
        await authorRule({
          name: 'b-first',
          priority: 1,
          conditions: [{ field: 'STATE', operator: 'EQUALS', value: 'READY' }],
          actions: [{ type: 'FAIL' }],
        });
        await authorRule({
          name: 'a-moves-later',
          priority: 2,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
        });

        const result = await evaluate(item);

        expect(mine(result).filter((rule) => rule.ruleName === ruleName('b-first'))).toHaveLength(
          1,
        );
        expect(ruleOf(result, 'b-first')).toMatchObject({ isMatched: false, actions: [] });
        expect(await stateCodeOf(item.id)).toBe('READY');
      });

      it('ends the evaluation at a matching flagged rule, across definitions, and reports where', async () => {
        const item = await newItem();
        const matches = [{ field: 'CODE', operator: 'EQUALS', value: item.code }];
        const stopper = await authorRule({
          name: 'stopper',
          priority: 10,
          isStopsEvaluation: true,
          conditions: matches,
          actions: [{ type: 'FORWARD', parameters: { recipients: RECIPIENTS } }],
        });
        await authorRule({
          name: 'after-stop',
          priority: 20,
          conditions: matches,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['stopper']);
        expect(ruleOf(result, 'stopper').actions[0]).toMatchObject({
          actionTypeCode: 'FORWARD',
          status: 'succeeded',
        });
        expect(ruleOf(result, 'after-stop')).toBeUndefined();
        expect(result.stoppedAtRuleId).toBe((await rulesOfDefinition(stopper.definitionId))[0].id);
        expect(await stateCodeOf(item.id)).toBe('RECEIVED');
      });

      it('runs the next definition when the flagged rule does not match', async () => {
        const item = await newItem();
        await authorRule({
          name: 'stopper-no-match',
          priority: 10,
          isStopsEvaluation: true,
          conditions: [{ field: 'CODE', operator: 'EQUALS', value: 'nope' }],
          actions: [{ type: 'FAIL' }],
        });
        await authorRule({
          name: 'second-definition',
          priority: 20,
          conditions: [{ field: 'CODE', operator: 'EQUALS', value: item.code }],
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['stopper-no-match', 'second-definition']);
        expect(matchedLabels(result)).toEqual(['second-definition']);
        expect(result.stoppedAtRuleId).toBeNull();
        expect(await stateCodeOf(item.id)).toBe('READY');
      });

      it('applies a flag saved between two evaluations to the second one', async () => {
        const item = await newItem();
        const matches = [{ field: 'CODE', operator: 'EQUALS', value: item.code }];
        const first = await authorRule({ name: 'flag-later', priority: 10, conditions: matches });
        await authorRule({ name: 'runs-unless-stopped', priority: 20, conditions: matches });

        const before = await evaluate(item);

        expect(orderOf(before)).toEqual(['flag-later', 'runs-unless-stopped']);
        expect(matchedLabels(before)).toEqual(['flag-later', 'runs-unless-stopped']);
        expect(before.stoppedAtRuleId).toBeNull();

        await saveOk({
          ...first.payload,
          rows: first.payload.rows.map((row) => ({ ...row, isStopsEvaluation: true })),
        });

        const after = await evaluate(item);

        expect(orderOf(after)).toEqual(['flag-later']);
        expect(after.stoppedAtRuleId).toBe((await rulesOfDefinition(first.definitionId))[0].id);
      });

      it('matches a rule with no conditions and ignores an inactive one', async () => {
        const item = await newItem();
        await authorRule({ name: 'no-conditions', priority: 1 });
        await authorRule({
          name: 'inactive',
          priority: 2,
          isActive: false,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
        });

        const result = await evaluate(item);

        expect(orderOf(result)).toEqual(['no-conditions']);
        expect(ruleOf(result, 'no-conditions').isMatched).toBe(true);
        expect(await stateCodeOf(item.id)).toBe('RECEIVED');
      });

      it('re-runs the actions on every call and reads the configuration again each time', async () => {
        const item = await newItem();
        const rule = await authorRule({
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

        // Switching the row off through the save API switches its rule off.
        await saveOk({
          ...rule.payload,
          rows: rule.payload.rows.map((row) => ({ ...row, isActive: false })),
        });

        expect(orderOf(await evaluate(item, PROBE_ENTITY_TYPE))).toEqual([]);
        expect(probeCalls.actionRuns).toBe(2);
      });
    });

    describe('failure isolation', () => {
      it('rolls back only the failing action between two succeeding ones', async () => {
        const item = await newItem();
        await authorRule({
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

      it('keeps later rules on the frozen state in the evaluation and shows the next one the rolled-back state, not the failed write', async () => {
        const item = await newItem();
        await authorRule({
          name: 'writes-then-fails',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          actions: [
            { type: 'WRITE_CHANNEL', parameters: { channel: 'before' }, sort: 1 },
            { type: 'WRITE_CHANNEL_THEN_FAIL', parameters: { channel: 'after' }, sort: 2 },
          ],
        });
        await authorRule({
          name: 'sees-before',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'STORED_CHANNEL', operator: 'EQUALS', value: 'before' }],
        });
        await authorRule({
          name: 'sees-after',
          priority: 3,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'STORED_CHANNEL', operator: 'EQUALS', value: 'after' }],
        });

        const first = await evaluate(item, PROBE_ENTITY_TYPE);

        expect(ruleOf(first, 'sees-before').isMatched).toBe(false);
        expect(ruleOf(first, 'sees-after').isMatched).toBe(false);
        expect(await storedChannel(item.id)).toBe('before');

        const second = await evaluate(item, PROBE_ENTITY_TYPE);

        expect(ruleOf(second, 'sees-before').isMatched).toBe(true);
        expect(ruleOf(second, 'sees-after').isMatched).toBe(false);
      });

      it('rolls back every write of the evaluation when the consumer transaction rolls back', async () => {
        const item = await newItem();
        await authorRule({
          name: 'in-consumer-transaction',
          priority: 1,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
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
        await authorRule({
          name: 'first',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }, never('no-1')],
        });
        await authorRule({
          name: 'second',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [never('no-2')],
        });

        await evaluate(item, PROBE_ENTITY_TYPE);

        expect(probeCalls.counted).toBe(1);
      });

      it('resolves the fact once per step even for the rule after one that ran an action', async () => {
        const item = await newItem();
        await authorRule({
          name: 'acts',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }],
          actions: [{ type: 'READ_CHANNEL' }],
        });
        await authorRule({
          name: 'reads-again',
          priority: 2,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'COUNTED', operator: 'EXISTS' }],
        });

        await evaluate(item, PROBE_ENTITY_TYPE);

        expect(probeCalls.counted).toBe(1);
      });

      it('reports a throwing resolver as an error, does not match its rule and evaluates the rest', async () => {
        const item = await newItem();
        await authorRule({
          name: 'broken',
          priority: 1,
          entityType: PROBE_ENTITY_TYPE,
          conditions: [{ field: 'BROKEN', operator: 'EXISTS' }],
        });
        await authorRule({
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
        await authorRule({
          name: 'dropped-field',
          priority: 1,
          conditions: [{ field: 'LEGACY', operator: 'EXISTS' }],
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' } }],
        });
        await authorRule({ name: 'other', priority: 2 });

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
        await authorRule({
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
        authorRule({
          name,
          priority: 1,
          actions: [{ type: 'MOVE_TO_STATE', parameters: { stateCode: `stateId:${stateCode}` } }],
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

      it('fails the action for a state code the machine no longer has', async () => {
        const item = await newItem();
        await move('READY', 'move-NOT_A_STATE');
        // The save rejects an unknown state code, so the code is withdrawn from the stored action
        // afterwards: the way a state removed from the machine would leave a saved rule behind.
        await db.execute(sql`UPDATE automation_rules_engine_action SET parameters = '{"stateCode":"stateId:NOT_A_STATE"}'::jsonb
          WHERE rule_id IN (SELECT id FROM automation_rules_engine_rule WHERE name = ${ruleName('move-NOT_A_STATE')})`);

        const rule = ruleOf(await evaluate(item), 'move-NOT_A_STATE');

        expect(rule.actions[0]).toMatchObject({ status: 'failed' });
        expect(rule.actions[0].error!.message).toContain('NOT_A_STATE');
      });

      it('starts each of two moves in one evaluation from the state the previous one left', async () => {
        const item = await newItem();
        await authorRule({
          name: 'two-moves',
          priority: 1,
          actions: [
            { type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:READY' }, sort: 1 },
            { type: 'MOVE_TO_STATE', parameters: { stateCode: 'stateId:SENT' }, sort: 2 },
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
        await authorRule({ name: 'fixture-action', priority: 1, actions: [{ type, parameters }] });

        const rule = ruleOf(await evaluate(await newItem()), 'fixture-action');

        expect(rule.actions[0]).toMatchObject({ status: 'succeeded', output: parameters });
      });
    });
  });
});
