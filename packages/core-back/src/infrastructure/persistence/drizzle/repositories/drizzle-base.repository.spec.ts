import { InternalServerErrorException } from '@nestjs/common';
import { defineRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import {
  numeric,
  PgDialect,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import type { Mock } from 'vitest';
import { QueryStatement } from '../../../../domain/persistence/query-dsl/index.js';
import { registerMaskedPropertySchemas } from '../../../../modules/type-handlers/masked-properties/masked-property-registry.js';
import { FieldSchema } from '../../../../modules/type-handlers/shared/type-handler.types.js';
import { DrizzleCriteria } from '../drizzle.criteria.js';
import { DrizzleRepositoryBase } from './drizzle-base.repository.js';

// ────────────────────────────────────────────────────────────────────
// Dedicated suite for the SHARED base-repository plumbing (F5 D7 task 2.7) —
// today only exercised INDIRECTLY through `DrizzleCatalystRepository`'s and
// `DrizzleRepository`'s own specs. Mirrors their fixture conventions: real
// (unconnected) pg-core tables + RQB v2 `defineRelations`, execution surface
// mocked (no live Postgres — a `Pool` pointed at a dead port never connects,
// construction is lazy).
// ────────────────────────────────────────────────────────────────────

class TestBaseRepository extends DrizzleRepositoryBase {
  async get(queryStatement?: QueryStatement): Promise<Record<string, unknown>[]> {
    return this.executeFindMany(queryStatement);
  }

  async getFirst(queryStatement?: QueryStatement): Promise<Record<string, unknown> | null> {
    return this.executeFindFirst(queryStatement);
  }

  async getCount(queryStatement?: QueryStatement): Promise<number> {
    return this.executeCount(queryStatement);
  }

  async aggregate(fn: 'max' | 'min' | 'sum', column: string): Promise<number> {
    return this.executeAggregate(fn, column);
  }

  exposeResolveRelationJoins(queryStatement: QueryStatement): Record<string, unknown> {
    const translation = this.translateStatement(queryStatement) as never;
    return this.resolveRelationJoins(translation);
  }

  exposeResolvePrimaryKeyFields(): string[] {
    return this.resolvePrimaryKeyFields();
  }
}

function createThenableBuilder(result: unknown, calls: Record<string, unknown[][]> = {}) {
  const record = (name: string, args: unknown[]) => {
    (calls[name] ??= []).push(args);
    return builder;
  };
  const builder: any = {
    select: (...args: unknown[]) => record('select', args),
    from: (...args: unknown[]) => record('from', args),
    leftJoin: (...args: unknown[]) => record('leftJoin', args),
    where: (...args: unknown[]) => record('where', args),
    orderBy: (...args: unknown[]) => record('orderBy', args),
    groupBy: (...args: unknown[]) => record('groupBy', args),
    limit: (...args: unknown[]) => record('limit', args),
    offset: (...args: unknown[]) => record('offset', args),
    then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return { builder, calls };
}

function createRepo({
  table,
  queryKey,
  rows = undefined as unknown[] | undefined,
  row = undefined as unknown,
  readRows = undefined as unknown[] | undefined,
  countResult = 0,
  builderResult = [] as unknown,
}: {
  table: unknown;
  queryKey: string;
  rows?: unknown[];
  row?: unknown;
  readRows?: unknown[];
  countResult?: number;
  builderResult?: unknown;
}) {
  const { builder, calls: builderCalls } = createThenableBuilder(builderResult);
  // Step 1 of a read (`select` -> core builder) resolves `readRows`; writes (`insert`/`update`/
  // `delete`) resolve `builderResult`. Both record on the same `builderCalls`. Without `readRows`, a
  // read resolves the rows a test names through `row`/`rows`, else `builderResult` (aggregation).
  const readResult =
    readRows ?? (rows?.length ? rows : row ? [row] : row === null || rows ? [] : builderResult);
  const { builder: readBuilder } = createThenableBuilder(readResult, builderCalls);
  const db = {
    query: {
      [queryKey]: {
        findMany: vi.fn().mockResolvedValue(rows ?? []),
        findFirst: vi.fn().mockResolvedValue(row ?? null),
      },
    },
    $count: vi.fn().mockResolvedValue(countResult),
    select: readBuilder.select,
    insert: vi.fn().mockReturnValue(builder),
    update: vi.fn().mockReturnValue(builder),
    delete: vi.fn().mockReturnValue(builder),
  };
  const repo = new TestBaseRepository();
  Object.assign(repo, {
    db,
    table,
    queryKey,
    criteria: new DrizzleCriteria(),
    aggregateName: 'TestAggregate',
  });
  return { repo, db, builderCalls };
}

const UUID_A = '11111111-1111-4111-8111-111111111111';

// The declared-relation check rejects any relation the registered FieldSchema does not declare, so
// every spec that sends `relations` through a repository registers a schema naming the relations
// its fixtures use (a relation Drizzle lacks is still declared, to keep reaching the Drizzle error).
const DECLARED_RELATION_NAMES = ['role', 'client', 'launchedByAccount', 'link', 'needed', 'unused'];
const FIXTURE_FIELD_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  ...DECLARED_RELATION_NAMES.map((name): FieldSchema => ({
    name,
    type: 'relation',
    cardinality: 'many',
    target: () => [{ name: 'id', type: 'id', nullable: false }],
  })),
];

beforeEach(() => {
  registerMaskedPropertySchemas({ TestAggregate: FIXTURE_FIELD_SCHEMA });
});

afterEach(() => {
  registerMaskedPropertySchemas({});
});

describe('DrizzleRepositoryBase', () => {
  // ────────────────────────────────────────────────────────────────
  // Unknown relation name guard (F5 D7 task 2.1/2.2) — the `targetTable`
  // crash.
  //
  // Root cause, verified empirically against real drizzle-orm 1.0.0-rc.4
  // (standalone repro, no core-back code involved): a schema with N
  // GENUINELY-registered relations loads them ALL simultaneously with zero
  // issue, one-to-one, one-to-many-through-a-pivot, and implicit
  // reverse-relation inference alike. The crash reproduces the INSTANT a
  // `with`/`relations` block names a relation that is NOT registered on the
  // table — even alone, with no other relation requested — because
  // drizzle-orm's `PgDialect.buildRelationalQuery` does
  // `tableConfig.relations[k]` and dereferences the result UNCONDITIONALLY
  // (`relation.targetTable`), with no existence check. This is NOT a
  // multi-relation assembly defect and NOT an upstream drizzle-orm bug to
  // work around — it is a missing input-validation guard on OUR seam: the F4
  // smoke's synthetic repro (`{user,client,roles,tenants}` on `iamAccount`)
  // crashed because `client` was never a real relation on that aggregate,
  // not because four relations were requested at once.
  // ────────────────────────────────────────────────────────────────
  describe('unknown relation name in a `relations` block (targetTable crash guard)', () => {
    const account = pgTable('account', {
      id: uuid('id').primaryKey(),
      name: text('name'),
      roleId: uuid('role_id'),
    });
    const role = pgTable('role', { id: uuid('id').primaryKey(), name: text('name') });

    // Mirrors the exact production shape: ONE real relation ("role"), plus
    // "client"/"tenants" deliberately left UNDECLARED — the DSL caller asks
    // for them anyway (a stale GraphQL selection or a typo'd relation name).
    const relationsDef = defineRelations({ account, role }, (r) => ({
      account: { role: r.one.role({ from: r.account.roleId, to: r.role.id }) },
    }));
    // Harvest the PROCESSED TablesRelationalConfig exactly as a live
    // connection carries it — the Pool never connects, construction is lazy.
    const harvestDb = drizzle({
      client: new Pool({ host: 'localhost', port: 1 }),
      schema: { account, role },
      relations: relationsDef,
    } as never);
    const processedRelations = (harvestDb as unknown as { _: { relations: unknown } })._.relations;

    it('rejects an unknown relation name with a descriptive error INSTEAD OF the raw drizzle-orm crash', async () => {
      const { repo, db } = createRepo({ table: account, queryKey: 'account' });
      // Wire the REAL RQB query builder (not the jest mock) so an
      // un-guarded call would hit ACTUAL drizzle-orm internals and crash —
      // proving the fix intercepts before the raw TypeError, not just that
      // our mock never calls it.
      Object.assign(db, {
        query: harvestDb.query,
        _: { relations: processedRelations },
      });

      await expect(repo.get({ relations: { role: true, client: true } })).rejects.toMatchObject({
        // NestJS exceptions are constructed with a message-bearing response;
        // toMatchObject on `.message` also works for a plain Error, so this
        // assertion holds whether the guard fires (InternalServerErrorException)
        // or — pre-fix — the raw drizzle-orm TypeError leaks through un-caught.
        message: expect.stringContaining('client'),
      });
      await expect(repo.get({ relations: { role: true, client: true } })).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
      await expect(repo.get({ relations: { role: true, client: true } })).rejects.not.toThrow(
        /targetTable/,
      );
    });

    it('still loads every relation when all of them ARE registered (regression guard — N-relation loading was never actually broken)', async () => {
      const { repo, db } = createRepo({
        table: account,
        queryKey: 'account',
        rows: [{ id: UUID_A, name: 'Ana', roleId: UUID_A }],
      });
      Object.assign(db, { _: { relations: processedRelations } });

      await expect(repo.get({ relations: { role: true } })).resolves.toEqual([
        { id: UUID_A, name: 'Ana', roleId: UUID_A },
      ]);
      expect(db.query.account.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ with: { role: true } }),
      );
    });

    it('is a no-op when the connection carries no relations registry at all (bare mock, unit-test default)', async () => {
      const { repo } = createRepo({
        table: account,
        queryKey: 'account',
        rows: [{ id: UUID_A }],
      });
      // NO db._ — the default shape every other spec in this file/sibling
      // specs uses when relation validation is not the point of the test.
      await expect(repo.get({ relations: { role: true } })).resolves.toEqual([{ id: UUID_A }]);
    });
  });

  // ────────────────────────────────────────────────────────────────
  // AU-4.1 measurement — noisy vs. silent failure of an unknown cross-BC
  // relation. Hypothesis under test (spike description): `assertKnownRelations`
  // (line ~358) starts with `if (!tableRelations) return;`, so a table whose
  // OWN entry in the processed relations registry doesn't resolve would skip
  // validation entirely and let an unknown relation through IN SILENCE.
  //
  // MEASURED (not read) via `defineRelations` on a table ("orphan") that
  // declares ZERO relations of its own and receives none from any other
  // table either: drizzle-orm's processed registry still creates an entry for
  // it — `relations: {}`, not `undefined`. An empty object is TRUTHY, so
  // `!tableRelations` is `false`: the guard never takes the early-return
  // branch, runs its lookup against the (empty) map, finds nothing, and
  // THROWS — exactly like the "billing-run" noisy example. The hypothesized
  // silent-skip path is NOT reachable for any real, schema-registered table;
  // it only fires when `db._` itself is absent (the bare-mock test default
  // covered by the sibling case above), a shape that never occurs once a
  // repository is wired to the live `@Global` Drizzle connection.
  //
  // A cross-BC relation reference falls into one of three buckets: declared in
  // `crossBcRelations` (`backend/src/@config/drizzle/aurora-drizzle-schema.ts`)
  // and resolving; belonging to a module or bounded context not yet generated
  // into `backend/src/@app/` (unreachable, not a failure); or genuinely
  // unregistered. This test proves the third bucket throws rather than silently
  // resolving to a blank column. The live inventory of the first bucket is
  // pinned by `aurora-drizzle-schema.spec.ts`'s `CROSS_BC_INVENTORY`, not by
  // a census in this comment — a hand-maintained count here would rot.
  //
  // IMPORTANT reconciliation with the spike's OWN silent-failure example:
  // `businessPartnerPortalSupplierDocument.tenant` — the exact relation named
  // in the "blank column, no error" observation — IS declared and resolving
  // (`aurora-drizzle-schema.ts:196-201`, asserted by
  // `aurora-drizzle-schema.spec.ts:150`). So that specific observation was
  // never caused by this guard skipping validation; `tenant` is a known
  // relation, the guard runs normally, and does not throw. Its blank value
  // has a DIFFERENT root cause outside this file's scope (most likely a null
  // `tenantId` on that one row, or a stale build predating the
  // `crossBcRelations` fix) — a separate follow-up, not this guard.
  // ────────────────────────────────────────────────────────────────
  describe('AU-4.1 — an unknown relation on a table with ZERO declared relations still throws (never silently skips)', () => {
    const parent = pgTable('parent', { id: uuid('id').primaryKey(), name: text('name') });
    // Registers no relation of its own, and no other table declares a
    // relation TO it either — the closest real-world shape to a freshly
    // generated aggregate whose cross-BC field was never added to
    // `crossBcRelations`.
    const orphan = pgTable('orphan', { id: uuid('id').primaryKey(), name: text('name') });

    const relationsDef = defineRelations({ parent, orphan }, () => ({}));
    const harvestDb = drizzle({
      client: new Pool({ host: 'localhost', port: 1 }),
      schema: { parent, orphan },
      relations: relationsDef,
    } as never);
    const processedRelations = (harvestDb as unknown as { _: { relations: unknown } })._.relations;

    it('registers an empty (truthy) relations map for the zero-relation table, not undefined', () => {
      const orphanEntry = (processedRelations as Record<string, { relations?: unknown }>).orphan;
      expect(orphanEntry).toBeDefined();
      expect(orphanEntry.relations).toEqual({});
    });

    it('throws "Unknown relation" — the silent-skip branch is NOT reached', async () => {
      const { repo, db } = createRepo({ table: orphan, queryKey: 'orphan' });
      Object.assign(db, { _: { relations: processedRelations } });

      await expect(repo.get({ relations: { launchedByAccount: true } })).rejects.toMatchObject({
        message: expect.stringContaining('launchedByAccount'),
      });
      await expect(repo.get({ relations: { launchedByAccount: true } })).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  // ────────────────────────────────────────────────────────────────
  // `assertSingleColumnJoin` / `collectNeededRelations` symmetry (F5 D7 task
  // 2.3/2.4).
  //
  // Asymmetry: `resolveRelationJoins` used to assert single-column-join
  // cardinality for EVERY to-one relation registered on the table,
  // regardless of whether the CURRENT translation's order/aggregation
  // actually references it — so a composite-FK to-one relation the query
  // never touches could still fail a query that has nothing to do with it.
  // `assertJoinableRelations` (the to-MANY guard right below it) already
  // gates on `collectNeededRelations` — the fix makes the composite-FK guard
  // see the SAME needed-set.
  // ────────────────────────────────────────────────────────────────
  describe('assertSingleColumnJoin only fires for relations the translation actually needs', () => {
    const parent = pgTable('parent', { id: uuid('id').primaryKey(), name: text('name') });
    const singleColTarget = pgTable('single_col_target', {
      id: uuid('id').primaryKey(),
      name: text('name'),
    });
    const compositeColTarget = pgTable(
      'composite_col_target',
      {
        partA: uuid('part_a'),
        partB: uuid('part_b'),
        label: text('label'),
      },
      (table) => [primaryKey({ columns: [table.partA, table.partB] })],
    );

    const relationsDef = defineRelations({ parent, singleColTarget, compositeColTarget }, (r) => ({
      parent: {
        // NEVER referenced by order/aggregation in the test below — a
        // composite (multi-column) FK the current query does not touch.
        unused: r.one.compositeColTarget({
          from: [r.parent.id, r.parent.id],
          to: [r.compositeColTarget.partA, r.compositeColTarget.partB],
        }),
        // The relation the test's `order` DOES reference — single-column,
        // perfectly joinable.
        needed: r.one.singleColTarget({ from: r.parent.id, to: r.singleColTarget.id }),
      },
    }));
    const harvestDb = drizzle({
      client: new Pool({ host: 'localhost', port: 1 }),
      schema: { parent, singleColTarget, compositeColTarget },
      relations: relationsDef,
    } as never);
    const processedRelations = (harvestDb as unknown as { _: { relations: unknown } })._.relations;

    it('does NOT reject the query when the unreferenced relation has a composite FK (fixed: symmetric gating)', () => {
      const { repo, db } = createRepo({ table: parent, queryKey: 'parent' });
      Object.assign(db, { _: { relations: processedRelations } });

      // order-by-relation on "needed" (single-column) routes to the
      // core select builder — "unused" (composite FK) is never mentioned.
      expect(() =>
        repo.exposeResolveRelationJoins({ order: [{ field: 'needed.name', dir: 'asc' }] }),
      ).not.toThrow();
    });

    it('derives the join from the real table columns, not from the relations-builder wrappers', () => {
      const { repo, db } = createRepo({ table: parent, queryKey: 'parent' });
      Object.assign(db, { _: { relations: processedRelations } });

      // `sourceColumns`/`targetColumns` hold `RelationsBuilderColumn` wrappers; joining on a
      // wrapper binds it as a parameter (`on $1 = $2`).
      const joins = repo.exposeResolveRelationJoins({
        order: [{ field: 'needed.name', dir: 'asc' }],
      }) as Record<string, { sourceColumn: unknown; targetColumn: unknown }>;

      expect(joins.needed.sourceColumn).toBe(parent.id);
      expect(joins.needed.targetColumn).toBe(singleColTarget.id);
    });

    it('still rejects when the query DOES need the composite-FK relation', () => {
      const { repo, db } = createRepo({ table: parent, queryKey: 'parent' });
      Object.assign(db, { _: { relations: processedRelations } });

      expect(() =>
        repo.exposeResolveRelationJoins({ order: [{ field: 'unused.label', dir: 'asc' }] }),
      ).toThrow(InternalServerErrorException);
    });
  });

  // ────────────────────────────────────────────────────────────────
  // Grouped-aggregation numeric coercion (F5 D7 task 2.5/2.6 — F1
  // limitation (c)).
  //
  // `coerceAggregateNumber` only ran on `executeAggregate`'s single
  // synthesized row (the port's `max`/`min`/`sum`) — a caller-composed
  // `aggregation` block WITH `groupBy` (the general DSL aggregation path,
  // e.g. a reporting cube's grouped stat) returned node-postgres's raw
  // STRING for `sum`/`avg` on every group row, untouched. `groupBy` columns
  // must be left AS-IS (they are not aggregate values).
  // ────────────────────────────────────────────────────────────────
  describe('grouped-aggregation rows coerce aggregate fields to numbers', () => {
    const orders = pgTable('orders', {
      id: uuid('id').primaryKey(),
      category: text('category'),
      amount: numeric('amount'),
    });

    it('coerces sum/avg driver strings but leaves the groupBy column untouched', async () => {
      const { repo, db } = createRepo({
        table: orders,
        queryKey: 'orders',
        builderResult: [
          { category: 'A', sum_amount: '150.50', avg_amount: '75.25' },
          { category: 'B', sum_amount: '42', avg_amount: '42' },
        ],
      });

      const result = await repo.get({
        aggregation: {
          groupBy: ['category'],
          fields: [
            { fn: 'sum', field: 'amount', as: 'sum_amount' },
            { fn: 'avg', field: 'amount', as: 'avg_amount' },
          ],
        },
      });

      expect(result).toEqual([
        { category: 'A', sum_amount: 150.5, avg_amount: 75.25 },
        { category: 'B', sum_amount: 42, avg_amount: 42 },
      ]);
      // The very thing a tautological test would skip: prove the VALUES are
      // actual numbers, not numeric-looking strings that merely compare
      // equal under `toEqual` (`'42' == 42` is NOT how `toEqual` works, but
      // guard explicitly against the regression this test exists for).
      expect(typeof result[0].sum_amount).toBe('number');
      expect(typeof result[1].avg_amount).toBe('number');
      expect(typeof result[0].category).toBe('string');
      expect(db).toBeDefined();
    });

    it('preserves null/undefined aggregate values instead of coercing to 0', async () => {
      const { repo } = createRepo({
        table: orders,
        queryKey: 'orders',
        builderResult: [{ category: 'EMPTY', sum_amount: null }],
      });

      const result = await repo.get({
        aggregation: {
          groupBy: ['category'],
          fields: [{ fn: 'sum', field: 'amount', as: 'sum_amount' }],
        },
      });

      expect(result[0].sum_amount).toBeNull();
    });

    // ──────────────────────────────────────────────────────────────
    // Regression guard (F5 round 1, ITEM 2): `Number()` was applied
    // UNCONDITIONALLY to every aggregate field key, regardless of the
    // underlying column type. `max`/`min` on a timestamp column returns a JS
    // `Date` over the node-postgres wire (not a string) — `Number(date)`
    // silently converts it to epoch-ms instead of leaving the `Date` alone.
    // `max`/`min` on a text column returns a plain non-numeric string —
    // `Number('shipped')` silently becomes `NaN`. Both must pass through
    // UNTOUCHED; only genuinely numeric strings (the sum/avg/count wire
    // shape) may be coerced.
    // ──────────────────────────────────────────────────────────────
    const events = pgTable('events', {
      id: uuid('id').primaryKey(),
      category: text('category'),
      status: text('status'),
      occurredAt: timestamp('occurred_at'),
    });

    it('leaves a max() aggregate on a timestamp column as a Date, not epoch-ms', async () => {
      const occurredAt = new Date('2025-06-15T10:00:00Z');
      const { repo } = createRepo({
        table: events,
        queryKey: 'events',
        builderResult: [{ category: 'A', max_occurredAt: occurredAt }],
      });

      const result = await repo.get({
        aggregation: {
          groupBy: ['category'],
          fields: [{ fn: 'max', field: 'occurredAt', as: 'max_occurredAt' }],
        },
      });

      expect(result[0].max_occurredAt).toBe(occurredAt);
      expect(result[0].max_occurredAt).toBeInstanceOf(Date);
    });

    it('leaves a max() aggregate on a text column as the original string, not NaN', async () => {
      const { repo } = createRepo({
        table: events,
        queryKey: 'events',
        builderResult: [{ category: 'A', max_status: 'shipped' }],
      });

      const result = await repo.get({
        aggregation: {
          groupBy: ['category'],
          fields: [{ fn: 'max', field: 'status', as: 'max_status' }],
        },
      });

      expect(result[0].max_status).toBe('shipped');
      expect(result[0].max_status).not.toBeNaN();
    });
  });

  describe('max / min / sum over an empty set', () => {
    const orders = pgTable('orders_empty', {
      id: uuid('id').primaryKey(),
      amount: numeric('amount'),
    });

    it.each(['max', 'min', 'sum'] as const)('%s keeps the null of an empty set', async (fn) => {
      const { repo } = createRepo({
        table: orders,
        queryKey: 'orders_empty',
        builderResult: [{ value: null }],
      });

      await expect(repo.aggregate(fn, 'amount')).resolves.toBeNull();
    });

    it('coerces the driver string of a non-empty set to a number', async () => {
      const { repo } = createRepo({
        table: orders,
        queryKey: 'orders_empty',
        builderResult: [{ value: '42.5' }],
      });

      await expect(repo.aggregate('max', 'amount')).resolves.toBe(42.5);
    });
  });

  // ────────────────────────────────────────────────────────────────
  // `resolvePrimaryKeyFields` — lifted coverage (composite + single-column),
  // exercised indirectly via `attachRelations` in the catalyst spec today.
  // ────────────────────────────────────────────────────────────────
  describe('resolvePrimaryKeyFields', () => {
    it('resolves a single-column primary key by metadata (not by assuming a column named "id")', () => {
      const rowId = pgTable('row_id_table', {
        rowId: uuid('row_id').primaryKey(),
        name: text('name'),
      });
      const { repo } = createRepo({ table: rowId, queryKey: 'rowIdTable' });

      expect(repo.exposeResolvePrimaryKeyFields()).toEqual(['rowId']);
    });

    it('resolves a table-level composite primary key', () => {
      const composite = pgTable(
        'composite_pk_table',
        { partA: uuid('part_a'), partB: uuid('part_b') },
        (table) => [primaryKey({ columns: [table.partA, table.partB] })],
      );
      const { repo } = createRepo({ table: composite, queryKey: 'compositePkTable' });

      expect(repo.exposeResolvePrimaryKeyFields().sort()).toEqual(['partA', 'partB']);
    });
  });

  // ────────────────────────────────────────────────────────────────
  // `executeCount` — distinct-count semantics (parent-table-only $count,
  // relation filters compile to EXISTS so joins can never inflate the total).
  // ────────────────────────────────────────────────────────────────
  describe('executeCount (distinct semantics — no join inflation)', () => {
    it('calls $count with the base table and the compiled where, never a join-inflated count', async () => {
      const roleTarget = pgTable('role_target', { id: uuid('id').primaryKey() });
      const accountTable = pgTable('account_count_table', {
        id: uuid('id').primaryKey(),
        roleId: uuid('role_id'),
      });
      const relationsDef = defineRelations({ accountTable, roleTarget }, (r) => ({
        accountTable: {
          role: r.one.roleTarget({ from: r.accountTable.roleId, to: r.roleTarget.id }),
        },
      }));
      const harvestDb = drizzle({
        client: new Pool({ host: 'localhost', port: 1 }),
        schema: { accountTable, roleTarget },
        relations: relationsDef,
      } as never);
      const processedRelations = (harvestDb as unknown as { _: { relations: unknown } })._
        .relations;

      const { repo, db } = createRepo({
        table: accountTable,
        queryKey: 'accountTable',
        countResult: 3,
      });
      Object.assign(db, { _: { relations: processedRelations } });

      const total = await repo.getCount({ where: { role: { id: { eq: UUID_A } } } });

      expect(total).toBe(3);
      expect(db.$count).toHaveBeenCalledTimes(1);
      const [table, whereSql] = (db.$count as Mock).mock.calls[0];
      expect(table).toBe(accountTable);
      expect(whereSql).toBeDefined();
    });
  });

  // ────────────────────────────────────────────────────────────────
  // Two-step reads: step 1 selects the parent rows with the core builder, step 2 (RQB, only when
  // relations are requested) shapes those rows. Step 2 keys the page with a bounded number of bind
  // parameters, proven by compiling its filter with the real PgDialect.
  // ────────────────────────────────────────────────────────────────
  describe('two-step reads', () => {
    const parentTable = pgTable('two_step_parent', {
      id: uuid('id').primaryKey(),
      name: text('name'),
    });
    const UUID_B = '22222222-2222-4222-8222-222222222222';
    const dialect = new PgDialect();

    /** Compiles the `RAW` filter step 2 handed to RQB, exactly as RQB would render it. */
    function compileStepTwoFilter(
      findMany: Mock,
      table: unknown,
    ): { sql: string; params: unknown[] } {
      const [config] = findMany.mock.calls[0];
      expect(Object.keys(config.where)).toEqual(['RAW']);
      return dialect.sqlToQuery(config.where.RAW(table, {}) as never);
    }

    it('selects the page with the core builder, then loads relations for the page keys only, keeping the page order', async () => {
      const { repo, db, builderCalls } = createRepo({
        table: parentTable,
        queryKey: 'twoStepParent',
        // Step 1 returns B before A: the page order the caller asked for.
        readRows: [
          { id: UUID_B, name: 'b' },
          { id: UUID_A, name: 'a' },
        ],
        // RQB gives no order guarantee for step 2.
        rows: [
          { id: UUID_A, name: 'a', role: { id: 'role-a' } },
          { id: UUID_B, name: 'b', role: { id: 'role-b' } },
        ],
      });

      const result = await repo.get({
        relations: { role: true },
        order: [{ field: 'name', dir: 'desc' }],
        limit: 2,
        offset: 0,
      });

      expect(builderCalls.limit).toEqual([[2]]);
      expect(builderCalls.offset).toEqual([[0]]);
      expect(db.query.twoStepParent.findMany).toHaveBeenCalledTimes(1);
      expect(db.query.twoStepParent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ with: { role: true } }),
      );
      const { params } = compileStepTwoFilter(db.query.twoStepParent.findMany as Mock, parentTable);
      expect(params).toEqual([[UUID_B, UUID_A]]);
      expect(result).toEqual([
        { id: UUID_B, name: 'b', role: { id: 'role-b' } },
        { id: UUID_A, name: 'a', role: { id: 'role-a' } },
      ]);
    });

    it('sends one statement and never touches db.query when no relation is requested', async () => {
      const { repo, db } = createRepo({
        table: parentTable,
        queryKey: 'twoStepParent',
        readRows: [{ id: UUID_A, name: 'a' }],
      });
      const selectSpy = vi.spyOn(db, 'select');

      const result = await repo.get({ limit: 1 });

      expect(result).toEqual([{ id: UUID_A, name: 'a' }]);
      expect(selectSpy).toHaveBeenCalledTimes(1);
      expect(db.query.twoStepParent.findMany).not.toHaveBeenCalled();
      expect(db.query.twoStepParent.findFirst).not.toHaveBeenCalled();
    });

    it('skips step 2 when step 1 returns no row', async () => {
      const { repo, db } = createRepo({
        table: parentTable,
        queryKey: 'twoStepParent',
        readRows: [],
      });

      await expect(repo.get({ relations: { role: true } })).resolves.toEqual([]);
      expect(db.query.twoStepParent.findMany).not.toHaveBeenCalled();
    });

    it('executeFindFirst selects with limit 1, loads relations, and never calls findFirst', async () => {
      const { repo, db, builderCalls } = createRepo({
        table: parentTable,
        queryKey: 'twoStepParent',
        readRows: [{ id: UUID_A, name: 'a' }],
        rows: [{ id: UUID_A, name: 'a', role: { id: 'role-a' } }],
      });

      const result = await repo.getFirst({ relations: { role: true } });

      expect(builderCalls.limit).toEqual([[1]]);
      expect(db.query.twoStepParent.findFirst).not.toHaveBeenCalled();
      expect(db.query.twoStepParent.findMany).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ id: UUID_A, name: 'a', role: { id: 'role-a' } });
    });

    it('executeFindFirst returns null when step 1 returns no row', async () => {
      const { repo, db } = createRepo({
        table: parentTable,
        queryKey: 'twoStepParent',
        readRows: [],
      });

      await expect(repo.getFirst({ relations: { role: true } })).resolves.toBeNull();
      expect(db.query.twoStepParent.findFirst).not.toHaveBeenCalled();
    });

    it('binds 70 000 single-column keys as ONE array parameter (= any($1))', async () => {
      const ids = Array.from({ length: 70_000 }, (_, index) => `id-${index}`);
      const { repo, db } = createRepo({
        table: parentTable,
        queryKey: 'twoStepParent',
        readRows: ids.map((id) => ({ id })),
        rows: [],
      });

      await repo.get({ relations: { role: true } });

      const compiled = compileStepTwoFilter(db.query.twoStepParent.findMany as Mock, parentTable);
      expect(compiled.sql).toBe('"two_step_parent"."id" = any($1)');
      expect(compiled.params).toHaveLength(1);
      expect(compiled.params[0]).toHaveLength(70_000);
    });

    it('binds a two-column composite key as two typed array parameters (unnest)', async () => {
      const pivot = pgTable(
        'two_step_pivot',
        { partA: uuid('part_a'), partB: text('part_b') },
        (table) => [primaryKey({ columns: [table.partA, table.partB] })],
      );
      const { repo, db } = createRepo({
        table: pivot,
        queryKey: 'twoStepPivot',
        readRows: [
          { partA: UUID_A, partB: 'x' },
          { partA: UUID_B, partB: 'y' },
        ],
        rows: [
          { partA: UUID_B, partB: 'y', link: { id: 2 } },
          { partA: UUID_A, partB: 'x', link: { id: 1 } },
        ],
      });

      const result = await repo.get({ relations: { link: true } });

      const compiled = compileStepTwoFilter(db.query.twoStepPivot.findMany as Mock, pivot);
      expect(compiled.sql).toBe(
        '("two_step_pivot"."part_a", "two_step_pivot"."part_b") in ' +
          '(select * from unnest($1::uuid[], $2::text[]))',
      );
      expect(compiled.params).toEqual([
        [UUID_A, UUID_B],
        ['x', 'y'],
      ]);
      expect(result).toEqual([
        { partA: UUID_A, partB: 'x', link: { id: 1 } },
        { partA: UUID_B, partB: 'y', link: { id: 2 } },
      ]);
    });
  });
});

// ────────────────────────────────────────────────────────────────────
// masked-property query guard — a repository that never assigns `aggregateName`
// (guard-masked-properties-in-query-dsl). `aggregateName!: string` has no runtime default, so an
// omitted assignment yields `undefined`, the registry lookup misses, and the guard fails OPEN in
// silence. The static contract test cannot see it either: it derives its universe of aggregates
// from the assignments themselves, so a repository with no assignment is simply absent from the
// audit. Latent today (61 of 61 assign it) — this pins it FAIL-CLOSED.
// ────────────────────────────────────────────────────────────────────
describe('assertQueryAvoidsMaskedProperties — a repository with no aggregateName fails CLOSED', () => {
  class NamelessRepository extends DrizzleRepositoryBase {
    runGuard(queryStatement: QueryStatement): void {
      this.assertQueryAvoidsMaskedProperties(queryStatement);
    }
  }

  it('throws instead of silently skipping the walk when aggregateName was never assigned', () => {
    const repo = new NamelessRepository();

    expect(() => repo.runGuard({ where: { anything: { eq: 'x' } } })).toThrow(/aggregateName/i);
  });

  it('throws even for an empty statement — the misconfiguration is the fault, not the query', () => {
    const repo = new NamelessRepository();

    expect(() => repo.runGuard({})).toThrow(/aggregateName/i);
  });

  it('does not throw once aggregateName is assigned', () => {
    const repo = new NamelessRepository();
    repo.aggregateName = 'SomeUnregisteredAggregate';

    expect(() => repo.runGuard({ where: { anything: { eq: 'x' } } })).not.toThrow();
  });
});
