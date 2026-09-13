"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const pg_core_1 = require("drizzle-orm/pg-core");
const pg_1 = require("pg");
const drizzle_criteria_1 = require("../drizzle.criteria");
const drizzle_base_repository_1 = require("./drizzle-base.repository");
// ────────────────────────────────────────────────────────────────────
// Dedicated suite for the SHARED base-repository plumbing (F5 D7 task 2.7) —
// today only exercised INDIRECTLY through `DrizzleCatalystRepository`'s and
// `DrizzleRepository`'s own specs. Mirrors their fixture conventions: real
// (unconnected) pg-core tables + RQB v2 `defineRelations`, execution surface
// mocked (no live Postgres — a `Pool` pointed at a dead port never connects,
// construction is lazy).
// ────────────────────────────────────────────────────────────────────
class TestBaseRepository extends drizzle_base_repository_1.DrizzleRepositoryBase {
    async get(queryStatement) {
        return this.executeFindMany(queryStatement);
    }
    async getFirst(queryStatement) {
        return this.executeFindFirst(queryStatement);
    }
    async getCount(queryStatement) {
        return this.executeCount(queryStatement);
    }
    exposeResolveRelationJoins(queryStatement) {
        const translation = this.translateStatement(queryStatement);
        return this.resolveRelationJoins(translation);
    }
    exposeResolvePrimaryKeyFields() {
        return this.resolvePrimaryKeyFields();
    }
}
function createThenableBuilder(result) {
    const calls = {};
    const record = (name, args) => {
        (calls[name] ??= []).push(args);
        return builder;
    };
    const builder = {
        select: (...args) => record('select', args),
        from: (...args) => record('from', args),
        leftJoin: (...args) => record('leftJoin', args),
        where: (...args) => record('where', args),
        orderBy: (...args) => record('orderBy', args),
        groupBy: (...args) => record('groupBy', args),
        limit: (...args) => record('limit', args),
        offset: (...args) => record('offset', args),
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
    };
    return { builder, calls };
}
function createRepo({ table, queryKey, rows = [], row = null, countResult = 0, builderResult = [], }) {
    const { builder, calls: builderCalls } = createThenableBuilder(builderResult);
    const db = {
        query: {
            [queryKey]: {
                findMany: jest.fn().mockResolvedValue(rows),
                findFirst: jest.fn().mockResolvedValue(row),
            },
        },
        $count: jest.fn().mockResolvedValue(countResult),
        select: builder.select,
        insert: jest.fn().mockReturnValue(builder),
        update: jest.fn().mockReturnValue(builder),
        delete: jest.fn().mockReturnValue(builder),
    };
    const repo = new TestBaseRepository();
    Object.assign(repo, {
        db,
        table,
        queryKey,
        criteria: new drizzle_criteria_1.DrizzleCriteria(),
        aggregateName: 'TestAggregate',
    });
    return { repo, db, builderCalls };
}
const UUID_A = '11111111-1111-4111-8111-111111111111';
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
        const account = (0, pg_core_1.pgTable)('account', {
            id: (0, pg_core_1.uuid)('id').primaryKey(),
            name: (0, pg_core_1.text)('name'),
            roleId: (0, pg_core_1.uuid)('role_id'),
        });
        const role = (0, pg_core_1.pgTable)('role', { id: (0, pg_core_1.uuid)('id').primaryKey(), name: (0, pg_core_1.text)('name') });
        // Mirrors the exact production shape: ONE real relation ("role"), plus
        // "client"/"tenants" deliberately left UNDECLARED — the DSL caller asks
        // for them anyway (a stale GraphQL selection or a typo'd relation name).
        const relationsDef = (0, drizzle_orm_1.defineRelations)({ account, role }, (r) => ({
            account: { role: r.one.role({ from: r.account.roleId, to: r.role.id }) },
        }));
        // Harvest the PROCESSED TablesRelationalConfig exactly as a live
        // connection carries it — the Pool never connects, construction is lazy.
        const harvestDb = (0, node_postgres_1.drizzle)({
            client: new pg_1.Pool({ host: 'localhost', port: 1 }),
            schema: { account, role },
            relations: relationsDef,
        });
        const processedRelations = harvestDb._.relations;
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
            await expect(repo.get({ relations: { role: true, client: true } })).rejects.toBeInstanceOf(common_1.InternalServerErrorException);
            await expect(repo.get({ relations: { role: true, client: true } })).rejects.not.toThrow(/targetTable/);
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
            expect(db.query.account.findMany).toHaveBeenCalledWith(expect.objectContaining({ with: { role: true } }));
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
    // Cross-referenced against the merged production config
    // (`backend/src/@config/drizzle/aurora-drizzle-schema.ts`): of the 30
    // cross-BC relation references the parent PRD counted, 16 are declared in
    // its hand-written `crossBcRelations` block and resolve correctly, 12
    // belong to a module or bounded context not yet generated into
    // `backend/src/@app/` (unreachable, not a failure), and the remaining 2
    // (`billerBillingRun.launchedByAccount`, `hubApp.accounts`) are genuinely
    // unregistered — this test proves those two, and every future case shaped
    // like them, throw rather than silently resolve to a blank column.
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
        const parent = (0, pg_core_1.pgTable)('parent', { id: (0, pg_core_1.uuid)('id').primaryKey(), name: (0, pg_core_1.text)('name') });
        // Registers no relation of its own, and no other table declares a
        // relation TO it either — the closest real-world shape to a freshly
        // generated aggregate whose cross-BC field was never added to
        // `crossBcRelations`.
        const orphan = (0, pg_core_1.pgTable)('orphan', { id: (0, pg_core_1.uuid)('id').primaryKey(), name: (0, pg_core_1.text)('name') });
        const relationsDef = (0, drizzle_orm_1.defineRelations)({ parent, orphan }, () => ({}));
        const harvestDb = (0, node_postgres_1.drizzle)({
            client: new pg_1.Pool({ host: 'localhost', port: 1 }),
            schema: { parent, orphan },
            relations: relationsDef,
        });
        const processedRelations = harvestDb._.relations;
        it('registers an empty (truthy) relations map for the zero-relation table, not undefined', () => {
            const orphanEntry = processedRelations.orphan;
            expect(orphanEntry).toBeDefined();
            expect(orphanEntry.relations).toEqual({});
        });
        it('throws "Unknown relation" — the silent-skip branch is NOT reached', async () => {
            const { repo, db } = createRepo({ table: orphan, queryKey: 'orphan' });
            Object.assign(db, { _: { relations: processedRelations } });
            await expect(repo.get({ relations: { launchedByAccount: true } })).rejects.toMatchObject({
                message: expect.stringContaining('launchedByAccount'),
            });
            await expect(repo.get({ relations: { launchedByAccount: true } })).rejects.toBeInstanceOf(common_1.InternalServerErrorException);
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
        const parent = (0, pg_core_1.pgTable)('parent', { id: (0, pg_core_1.uuid)('id').primaryKey(), name: (0, pg_core_1.text)('name') });
        const singleColTarget = (0, pg_core_1.pgTable)('single_col_target', {
            id: (0, pg_core_1.uuid)('id').primaryKey(),
            name: (0, pg_core_1.text)('name'),
        });
        const compositeColTarget = (0, pg_core_1.pgTable)('composite_col_target', {
            partA: (0, pg_core_1.uuid)('part_a'),
            partB: (0, pg_core_1.uuid)('part_b'),
            label: (0, pg_core_1.text)('label'),
        }, (table) => [(0, pg_core_1.primaryKey)({ columns: [table.partA, table.partB] })]);
        const relationsDef = (0, drizzle_orm_1.defineRelations)({ parent, singleColTarget, compositeColTarget }, (r) => ({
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
        const harvestDb = (0, node_postgres_1.drizzle)({
            client: new pg_1.Pool({ host: 'localhost', port: 1 }),
            schema: { parent, singleColTarget, compositeColTarget },
            relations: relationsDef,
        });
        const processedRelations = harvestDb._.relations;
        it('does NOT reject the query when the unreferenced relation has a composite FK (fixed: symmetric gating)', () => {
            const { repo, db } = createRepo({ table: parent, queryKey: 'parent' });
            Object.assign(db, { _: { relations: processedRelations } });
            // order-by-relation on "needed" (single-column) routes to the
            // core-builder fallback — "unused" (composite FK) is never mentioned.
            expect(() => repo.exposeResolveRelationJoins({ order: [{ field: 'needed.name', dir: 'asc' }] })).not.toThrow();
        });
        it('still rejects when the query DOES need the composite-FK relation', () => {
            const { repo, db } = createRepo({ table: parent, queryKey: 'parent' });
            Object.assign(db, { _: { relations: processedRelations } });
            expect(() => repo.exposeResolveRelationJoins({ order: [{ field: 'unused.label', dir: 'asc' }] })).toThrow(common_1.InternalServerErrorException);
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
        const orders = (0, pg_core_1.pgTable)('orders', {
            id: (0, pg_core_1.uuid)('id').primaryKey(),
            category: (0, pg_core_1.text)('category'),
            amount: (0, pg_core_1.numeric)('amount'),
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
        const events = (0, pg_core_1.pgTable)('events', {
            id: (0, pg_core_1.uuid)('id').primaryKey(),
            category: (0, pg_core_1.text)('category'),
            status: (0, pg_core_1.text)('status'),
            occurredAt: (0, pg_core_1.timestamp)('occurred_at'),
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
    // ────────────────────────────────────────────────────────────────
    // `resolvePrimaryKeyFields` — lifted coverage (composite + single-column),
    // exercised indirectly via `attachRelations` in the catalyst spec today.
    // ────────────────────────────────────────────────────────────────
    describe('resolvePrimaryKeyFields', () => {
        it('resolves a single-column primary key by metadata (not by assuming a column named "id")', () => {
            const rowId = (0, pg_core_1.pgTable)('row_id_table', {
                rowId: (0, pg_core_1.uuid)('row_id').primaryKey(),
                name: (0, pg_core_1.text)('name'),
            });
            const { repo } = createRepo({ table: rowId, queryKey: 'rowIdTable' });
            expect(repo.exposeResolvePrimaryKeyFields()).toEqual(['rowId']);
        });
        it('resolves a table-level composite primary key', () => {
            const composite = (0, pg_core_1.pgTable)('composite_pk_table', { partA: (0, pg_core_1.uuid)('part_a'), partB: (0, pg_core_1.uuid)('part_b') }, (table) => [(0, pg_core_1.primaryKey)({ columns: [table.partA, table.partB] })]);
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
            const roleTarget = (0, pg_core_1.pgTable)('role_target', { id: (0, pg_core_1.uuid)('id').primaryKey() });
            const accountTable = (0, pg_core_1.pgTable)('account_count_table', {
                id: (0, pg_core_1.uuid)('id').primaryKey(),
                roleId: (0, pg_core_1.uuid)('role_id'),
            });
            const relationsDef = (0, drizzle_orm_1.defineRelations)({ accountTable, roleTarget }, (r) => ({
                accountTable: {
                    role: r.one.roleTarget({ from: r.accountTable.roleId, to: r.roleTarget.id }),
                },
            }));
            const harvestDb = (0, node_postgres_1.drizzle)({
                client: new pg_1.Pool({ host: 'localhost', port: 1 }),
                schema: { accountTable, roleTarget },
                relations: relationsDef,
            });
            const processedRelations = harvestDb._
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
            const [table, whereSql] = db.$count.mock.calls[0];
            expect(table).toBe(accountTable);
            expect(whereSql).toBeDefined();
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
    class NamelessRepository extends drizzle_base_repository_1.DrizzleRepositoryBase {
        runGuard(queryStatement) {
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
//# sourceMappingURL=drizzle-base.repository.spec.js.map