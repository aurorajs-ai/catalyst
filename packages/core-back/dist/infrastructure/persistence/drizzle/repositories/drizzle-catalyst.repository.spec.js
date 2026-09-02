"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const pg_core_1 = require("drizzle-orm/pg-core");
const pg_1 = require("pg");
const masked_property_exemption_1 = require("../../../../modules/type-handlers/masked-properties/masked-property-exemption");
const masked_property_query_error_1 = require("../../../../modules/type-handlers/masked-properties/masked-property-query.error");
const masked_property_registry_1 = require("../../../../modules/type-handlers/masked-properties/masked-property-registry");
const drizzle_criteria_1 = require("../drizzle.criteria");
const drizzle_catalyst_repository_1 = require("./drizzle-catalyst.repository");
// ────────────────────────────────────────────────────────────────────
// Fixtures — a table WITH createdAt/updatedAt columns (models are declared
// timestamps:false so the repository must hand-stamp) and one WITHOUT them.
// ────────────────────────────────────────────────────────────────────
const stamped = (0, pg_core_1.pgTable)('stamped', {
    id: (0, pg_core_1.uuid)('id').primaryKey(),
    name: (0, pg_core_1.text)('name'),
    roleId: (0, pg_core_1.uuid)('role_id'),
    createdAt: (0, pg_core_1.timestamp)('created_at'),
    updatedAt: (0, pg_core_1.timestamp)('updated_at'),
});
const bare = (0, pg_core_1.pgTable)('bare', {
    id: (0, pg_core_1.uuid)('id').primaryKey(),
    name: (0, pg_core_1.text)('name'),
});
/** Join target for the core-builder fallback tests (ITEM 1 / ITEM 7). */
const roles = (0, pg_core_1.pgTable)('roles', {
    id: (0, pg_core_1.uuid)('id').primaryKey(),
    name: (0, pg_core_1.text)('name'),
});
class TestRepository extends drizzle_catalyst_repository_1.DrizzleCatalystRepository {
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
        values: (...args) => record('values', args),
        set: (...args) => record('set', args),
        onConflictDoUpdate: (...args) => record('onConflictDoUpdate', args),
        onConflictDoNothing: (...args) => record('onConflictDoNothing', args),
        returning: (...args) => record('returning', args),
        then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
    };
    return { builder, calls };
}
function createRepo({ table = stamped, queryKey = 'stamped', rows = [], row = null, countResult = 0, builderResult = [], } = {}) {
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
    const repo = new TestRepository();
    Object.assign(repo, {
        db,
        table,
        queryKey,
        criteria: new drizzle_criteria_1.DrizzleCriteria(),
        aggregateName: 'TestAggregate',
        auditingRunner: { create: jest.fn() },
    });
    return { repo, db, builder, builderCalls };
}
const UUID_A = '22222222-2222-4222-8222-222222222222';
describe('DrizzleCatalystRepository', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('timestamp stamping (models with timestamps: false)', () => {
        it('create stamps createdAt and updatedAt when the table declares those columns', async () => {
            const { repo, builderCalls } = createRepo({ row: null, builderResult: [{ id: UUID_A }] });
            await repo.create({ id: UUID_A, name: 'Ana' });
            const [data] = builderCalls.values[0];
            expect(typeof data.createdAt).toBe('string');
            expect(typeof data.updatedAt).toBe('string');
            // ISO-8601 stamps
            expect(() => new Date(data.createdAt)).not.toThrow();
        });
        it('updateById stamps only updatedAt', async () => {
            const { repo, builderCalls } = createRepo({
                row: { id: UUID_A, name: 'Old' },
                builderResult: [{ id: UUID_A }],
            });
            await repo.updateById({ id: UUID_A, name: 'New' });
            const [payload] = builderCalls.set[0];
            expect(typeof payload.updatedAt).toBe('string');
            expect(payload).not.toHaveProperty('createdAt');
        });
        it('upsert stamps updatedAt and keeps a caller-provided createdAt', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            const providedCreatedAt = '2020-01-01T00:00:00.000Z';
            await repo.upsert({ id: UUID_A, name: 'Ana', createdAt: providedCreatedAt });
            const [data] = builderCalls.values[0];
            expect(data.createdAt).toBe(providedCreatedAt);
            expect(typeof data.updatedAt).toBe('string');
            expect(data.updatedAt).not.toBe(providedCreatedAt);
        });
        it('upsert stamps createdAt when the caller does not provide one', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            await repo.upsert({ id: UUID_A, name: 'Ana' });
            const [data] = builderCalls.values[0];
            expect(typeof data.createdAt).toBe('string');
        });
        it('upsert excludes the stamped createdAt and the conflict-target column from the ON CONFLICT SET payload', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            await repo.upsert({ id: UUID_A, name: 'Ana' });
            // createdAt/id still travel in `values` (for the insert branch) but
            // must never rewrite an existing row's createdAt or conflict key.
            const [data] = builderCalls.values[0];
            expect(data).toHaveProperty('createdAt');
            expect(data).toHaveProperty('id', UUID_A);
            const [conflictConfig] = builderCalls.onConflictDoUpdate[0];
            const set = conflictConfig.set;
            expect(set).not.toHaveProperty('createdAt');
            expect(set).not.toHaveProperty('id');
            expect(set).toHaveProperty('name', 'Ana');
            expect(set).toHaveProperty('updatedAt');
        });
        it('does NOT stamp when the table has no timestamp columns', async () => {
            const { repo, builderCalls } = createRepo({
                table: bare,
                queryKey: 'bare',
                row: null,
                builderResult: [{ id: UUID_A }],
            });
            await repo.create({ id: UUID_A, name: 'Ana' });
            const [data] = builderCalls.values[0];
            expect(data).not.toHaveProperty('createdAt');
            expect(data).not.toHaveProperty('updatedAt');
        });
        it('insert (bulk) stamps every row', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ id: '1' }, { id: '2' }] });
            await repo.insert([
                { id: '1', name: 'a' },
                { id: '2', name: 'b' },
            ]);
            const [data] = builderCalls.values[0];
            for (const rowData of data) {
                expect(typeof rowData.createdAt).toBe('string');
                expect(typeof rowData.updatedAt).toBe('string');
            }
        });
    });
    describe('catalyst flavor (plain rows, no mapper)', () => {
        it('paginate returns rows directly without mapping', async () => {
            const { repo } = createRepo({ rows: [{ id: '1' }], countResult: 1 });
            const result = await repo.paginate();
            expect(result).toEqual({ total: 1, count: 1, rows: [{ id: '1' }] });
        });
        it('findById returns the raw row', async () => {
            const { repo } = createRepo({ row: { id: UUID_A, name: 'Ana' } });
            const result = await repo.findById(UUID_A);
            expect(result).toEqual({ id: UUID_A, name: 'Ana' });
        });
        it('create rejects duplicates with ConflictException', async () => {
            const { repo } = createRepo({ row: { id: UUID_A } });
            await expect(repo.create({ id: UUID_A, name: 'Ana' })).rejects.toBeInstanceOf(common_1.ConflictException);
        });
        it('updateById throws NotFoundException for a missing row', async () => {
            const { repo } = createRepo({ row: null });
            await expect(repo.updateById({ id: UUID_A })).rejects.toBeInstanceOf(common_1.NotFoundException);
        });
        // ITEM 3 pin: an explicit empty `findArguments` compiles an empty where —
        // the pre-check `findFirst` still matches (mocked to return a row), so
        // NotFoundException never fires, and the write reaches the last line of
        // defense in `executeUpdate` (`assertWhereSqlPresent`) with `whereSql`
        // undefined and `allowNoWhere` false (updateById never threads `allRows`).
        it('updateById({...}, { findArguments: {} }) hits assertWhereSqlPresent, not NotFoundException', async () => {
            const { repo, db } = createRepo({ row: { id: UUID_A, name: 'Old' } });
            await expect(repo.updateById({ id: UUID_A, name: 'New' }, { findArguments: {} })).rejects.toBeInstanceOf(common_1.InternalServerErrorException);
            expect(db.update).not.toHaveBeenCalled();
        });
        it('deleteById deletes with .returning()', async () => {
            const { repo, db, builderCalls } = createRepo({
                row: { id: UUID_A },
                builderResult: [{ id: UUID_A }],
            });
            await repo.deleteById(UUID_A);
            expect(db.delete).toHaveBeenCalled();
            expect(builderCalls.returning).toHaveLength(1);
        });
        // Defense-in-depth pin (ITEM 2): `deleteById(undefined)` with no
        // `findArguments` compiles an EMPTY where (`toEqWhere({})`), so the
        // pre-check `findFirst` matches the FIRST row in the table instead of
        // returning null — the NotFoundException guard never fires. Without the
        // `executeDelete` last-line-of-defense, `compileWhereSql` would resolve
        // to `undefined` and `.where(undefined)` would wipe every row.
        it('deleteById(undefined) with no findArguments must NOT wipe the table', async () => {
            const { repo, db } = createRepo({ row: { id: UUID_A, name: 'Ana' } });
            // ITEM 3 pin: the last line of defense (`assertWhereSqlPresent` in
            // drizzle-base.repository.ts) must fire the InternalServerErrorException
            // branch specifically — not just "some" rejection — and db.delete must
            // never be reached.
            await expect(repo.deleteById(undefined)).rejects.toBeInstanceOf(common_1.InternalServerErrorException);
            expect(db.delete).not.toHaveBeenCalled();
        });
        it('deleteById(undefined, { findArguments: {} }) hits assertWhereSqlPresent, not NotFoundException', async () => {
            const { repo, db } = createRepo({ row: { id: UUID_A, name: 'Ana' } });
            await expect(repo.deleteById(undefined, { findArguments: {} })).rejects.toBeInstanceOf(common_1.InternalServerErrorException);
            expect(db.delete).not.toHaveBeenCalled();
        });
    });
    describe('bulk write guards — empty where / allRows escape hatch (ITEM 1)', () => {
        it('rejects an update without a where statement', async () => {
            const { repo } = createRepo();
            await expect(repo.update({ id: UUID_A, name: 'X' })).rejects.toBeInstanceOf(common_1.BadRequestException);
        });
        // ITEM 4: the plain `update()` guard message was copy-pasted from
        // `updateAndIncrement()`'s wording ("To increment multiple records...").
        // `update()` never increments anything — reword to say "update".
        it('rejects an update without a where statement with an "update" (not "increment") message', async () => {
            const { repo } = createRepo();
            await expect(repo.update({ id: UUID_A, name: 'X' })).rejects.toThrow('To update multiple records, you must define a where statement else use allRows: true, property in updateOptions');
        });
        // Security regression pin: `where: {}` is truthy in JS — a `!queryStatement.where`
        // guard alone lets it slip through and compile to `.where(undefined)`,
        // which drizzle-orm executes as an unconditional full-table UPDATE.
        it('rejects an update with an empty where object the same way as a missing where', async () => {
            const { repo, db } = createRepo();
            await expect(repo.update({ id: UUID_A, name: 'X' }, { queryStatement: { where: {} } })).rejects.toBeInstanceOf(common_1.BadRequestException);
            expect(db.update).not.toHaveBeenCalled();
        });
        it('allows an update with no where statement when allRows: true is set', async () => {
            const { repo, db, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            await repo.update({ id: UUID_A, name: 'X' }, { updateOptions: { allRows: true } });
            expect(db.update).toHaveBeenCalledWith(stamped);
            expect(builderCalls.set).toHaveLength(1);
        });
        it('rejects an increment with an empty where object the same way as a missing where', async () => {
            const { repo, db } = createRepo();
            await expect(repo.updateAndIncrement({ id: UUID_A, name: 5 }, {
                queryStatement: { where: {} },
            })).rejects.toBeInstanceOf(common_1.BadRequestException);
            expect(db.update).not.toHaveBeenCalled();
        });
        it('allows an increment with no where statement when allRows: true is set', async () => {
            const { repo, db, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            await repo.updateAndIncrement({ id: UUID_A, name: 5 }, {
                updateAndIncrementOptions: { allRows: true },
            });
            expect(db.update).toHaveBeenCalledWith(stamped);
            expect(builderCalls.set).toHaveLength(1);
        });
        it('rejects a delete without a where statement', async () => {
            const { repo } = createRepo();
            await expect(repo.delete()).rejects.toBeInstanceOf(common_1.BadRequestException);
        });
        it('rejects a delete with an empty where object the same way as a missing where', async () => {
            const { repo, db } = createRepo();
            await expect(repo.delete({ queryStatement: { where: {} } })).rejects.toBeInstanceOf(common_1.BadRequestException);
            expect(db.delete).not.toHaveBeenCalled();
        });
        it('allows a delete with no where statement when allRows: true is set', async () => {
            const { repo, db, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            await repo.delete({ deleteOptions: { allRows: true } });
            expect(db.delete).toHaveBeenCalledWith(stamped);
            expect(builderCalls.returning).toHaveLength(1);
        });
    });
    describe('find() core-fallback path (ITEM 1)', () => {
        it('returns the first row via the core builder instead of throwing on an order-by-relation query', async () => {
            const firstRow = { id: UUID_A, name: 'Ana' };
            const { repo, builderCalls } = createRepo({ builderResult: [firstRow] });
            Object.assign(repo, {
                relationJoins: {
                    role: { table: roles, sourceColumn: stamped.roleId, targetColumn: roles.id },
                },
            });
            const result = await repo.find({
                queryStatement: { order: [{ field: 'role.name', dir: 'asc' }] },
            });
            expect(result).toEqual(firstRow);
        });
        it('applies limit-1 semantics to the core-fallback select regardless of the DSL limit', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
            Object.assign(repo, {
                relationJoins: {
                    role: { table: roles, sourceColumn: stamped.roleId, targetColumn: roles.id },
                },
            });
            await repo.find({
                queryStatement: { order: [{ field: 'role.name', dir: 'asc' }] },
            });
            expect(builderCalls.limit).toEqual([[1]]);
        });
        it('returns null (not undefined) when the core fallback yields no rows', async () => {
            const { repo } = createRepo({ builderResult: [] });
            Object.assign(repo, {
                relationJoins: {
                    role: { table: roles, sourceColumn: stamped.roleId, targetColumn: roles.id },
                },
            });
            const result = await repo.find({
                queryStatement: { order: [{ field: 'role.name', dir: 'asc' }] },
            });
            expect(result).toBeNull();
        });
    });
    describe('max/min/sum strip order/limit/offset from the aggregate statement (ITEM 7)', () => {
        it('does not carry a DSL order/limit/offset onto the synthesized aggregate select', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ value: '42' }] });
            await repo.max('name', {
                queryStatement: {
                    order: [{ field: 'name', dir: 'asc' }],
                    limit: 10,
                    offset: 5,
                },
            });
            expect(builderCalls.orderBy).toBeUndefined();
            expect(builderCalls.limit).toBeUndefined();
            expect(builderCalls.offset).toBeUndefined();
        });
        it('still applies a where clause alongside the stripped order/limit/offset', async () => {
            const { repo, builderCalls } = createRepo({ builderResult: [{ value: '7' }] });
            await repo.sum('name', {
                queryStatement: {
                    where: { name: { eq: 'x' } },
                    limit: 10,
                },
            });
            expect(builderCalls.where).toHaveLength(1);
            expect(builderCalls.limit).toBeUndefined();
        });
    });
});
// ────────────────────────────────────────────────────────────────────
// Limitation (b) closed by retarget-cli-codegen-to-drizzle §11.3/11.4:
// `attachRelations` resolves the primary key from TABLE METADATA instead of
// assuming a column literally named `id`. Tables with a non-`id` PK or a
// composite PK re-attach their relations on the core-fallback path instead
// of silently skipping them.
// ────────────────────────────────────────────────────────────────────
const coded = (0, pg_core_1.pgTable)('coded', {
    code: (0, pg_core_1.varchar)('code').primaryKey(),
    name: (0, pg_core_1.text)('name'),
    roleId: (0, pg_core_1.uuid)('role_id'),
});
const membership = (0, pg_core_1.pgTable)('membership', {
    userId: (0, pg_core_1.uuid)('user_id'),
    roleId: (0, pg_core_1.uuid)('role_id'),
    note: (0, pg_core_1.text)('note'),
}, (table) => [(0, pg_core_1.primaryKey)({ columns: [table.userId, table.roleId] })]);
describe('attachRelations resolves the primary key from table metadata (limitation b)', () => {
    it('re-attaches relations for a table whose PK is NOT named id (was silently skipped)', async () => {
        const flatRows = [
            { code: 'A', name: 'Ana', roleId: UUID_A },
            { code: 'B', name: 'Bob', roleId: UUID_A },
        ];
        const relatedRows = [
            { code: 'A', role: { id: UUID_A, name: 'admin' } },
            { code: 'B', role: { id: UUID_A, name: 'admin' } },
        ];
        const { repo, db } = createRepo({
            table: coded,
            queryKey: 'coded',
            rows: relatedRows,
            builderResult: flatRows,
        });
        Object.assign(repo, {
            relationJoins: {
                role: { table: roles, sourceColumn: coded.roleId, targetColumn: roles.id },
            },
        });
        const statement = {
            order: [{ field: 'role.name', dir: 'asc' }],
            relations: { role: true },
        };
        const result = await repo.get({ queryStatement: statement });
        // the shaping query MUST have run, keyed by the REAL pk column (code)
        expect(db.query.coded.findMany).toHaveBeenCalledTimes(1);
        expect(db.query.coded.findMany).toHaveBeenCalledWith({
            where: { code: { in: ['A', 'B'] } },
            with: { role: true },
        });
        expect(result).toEqual([
            { code: 'A', name: 'Ana', roleId: UUID_A, role: { id: UUID_A, name: 'admin' } },
            { code: 'B', name: 'Bob', roleId: UUID_A, role: { id: UUID_A, name: 'admin' } },
        ]);
    });
    it('re-attaches relations for a table with a COMPOSITE primary key', async () => {
        const UUID_B = '33333333-3333-4333-8333-333333333333';
        const flatRows = [{ userId: UUID_A, roleId: UUID_B, note: 'x' }];
        const relatedRows = [{ userId: UUID_A, roleId: UUID_B, role: { id: UUID_B, name: 'admin' } }];
        const { repo, db } = createRepo({
            table: membership,
            queryKey: 'membership',
            rows: relatedRows,
            builderResult: flatRows,
        });
        Object.assign(repo, {
            relationJoins: {
                role: { table: roles, sourceColumn: membership.roleId, targetColumn: roles.id },
            },
        });
        const statement = {
            order: [{ field: 'role.name', dir: 'asc' }],
            relations: { role: true },
        };
        const result = await repo.get({ queryStatement: statement });
        expect(db.query.membership.findMany).toHaveBeenCalledTimes(1);
        const findManyConfig = db.query.membership.findMany.mock.calls[0][0];
        // composite key: one OR branch per parent row, matching BOTH pk columns
        expect(findManyConfig.with).toEqual({ role: true });
        expect(findManyConfig.where).toEqual({
            OR: [{ userId: { eq: UUID_A }, roleId: { eq: UUID_B } }],
        });
        expect(result).toEqual([
            { userId: UUID_A, roleId: UUID_B, note: 'x', role: { id: UUID_B, name: 'admin' } },
        ]);
    });
    it('still works for the conventional id PK (regression guard)', async () => {
        const flatRows = [{ id: UUID_A, name: 'Ana', roleId: UUID_A }];
        const relatedRows = [{ id: UUID_A, role: { id: UUID_A, name: 'admin' } }];
        const { repo, db } = createRepo({ rows: relatedRows, builderResult: flatRows });
        Object.assign(repo, {
            relationJoins: {
                role: { table: roles, sourceColumn: stamped.roleId, targetColumn: roles.id },
            },
        });
        const statement = {
            order: [{ field: 'role.name', dir: 'asc' }],
            relations: { role: true },
        };
        const result = await repo.get({ queryStatement: statement });
        expect(db.query.stamped.findMany).toHaveBeenCalledWith({
            where: { id: { in: [UUID_A] } },
            with: { role: true },
        });
        expect(result).toEqual([
            { id: UUID_A, name: 'Ana', roleId: UUID_A, role: { id: UUID_A, name: 'admin' } },
        ]);
    });
});
// ────────────────────────────────────────────────────────────────────
// Relation-key `where` on the $count path (F4 E2E finding).
//
// A relation key inside `where` (EXISTS-on-parent, e.g.
// `{ role: { name: { iLike } } }`) compiles through
// `criteria.whereToSql(table, where, relationsContext)`. Without the RQB v2
// relational context, drizzle's `relationsFilterToSQL` throws
// `Unknown relational filter field` — which broke every paginate whose
// search/filter touched a relation column (rows resolved via RQB, the COUNT
// died). The context must be derived from the connection's processed
// relations registry (`db._.relations`, keyed by `queryKey`).
// ────────────────────────────────────────────────────────────────────
describe('relation-key where on the $count path (relations context derivation)', () => {
    // Harvest the PROCESSED TablesRelationalConfig exactly as a live connection
    // carries it: `drizzle({ client, schema, relations })` → `db._.relations`.
    // The Pool never connects — construction is lazy.
    const relationsDef = (0, drizzle_orm_1.defineRelations)({ stamped, roles }, (r) => ({
        stamped: { role: r.one.roles({ from: r.stamped.roleId, to: r.roles.id }) },
    }));
    // Same `as never` the production DrizzleConfigModule uses: the drizzle()
    // config overloads reject mixed schema+relations inference.
    const harvestDb = (0, node_postgres_1.drizzle)({
        client: new pg_1.Pool({ host: 'localhost', port: 1 }),
        schema: { stamped, roles },
        relations: relationsDef,
    });
    const processedRelations = harvestDb._.relations;
    it('paginate compiles a relation-key where for $count instead of throwing', async () => {
        const { repo, db } = createRepo({ rows: [], countResult: 0 });
        Object.assign(db, { _: { relations: processedRelations } });
        const statement = {
            where: { or: [{ name: { iLike: '%ana%' } }, { role: { name: { iLike: '%ana%' } } }] },
            order: [{ field: 'id', dir: 'desc' }],
            limit: 10,
            offset: 0,
        };
        await expect(repo.paginate({ queryStatement: statement })).resolves.toEqual({
            total: 0,
            count: 0,
            rows: [],
        });
        // paginate counts twice: total (constraint-only → empty where here) and
        // count (the composed query where). The compiled EXISTS filter must reach
        // the SECOND $count as real SQL, not undefined.
        expect(db.$count).toHaveBeenCalledTimes(2);
        const countWhere = db.$count.mock.calls[1][1];
        expect(countWhere).toBeDefined();
    });
    it('derives the context ONCE and caches it on the repository (reference identity, F4 round1 ITEM 5c)', async () => {
        const { repo, db } = createRepo({ rows: [], countResult: 0 });
        Object.assign(db, { _: { relations: processedRelations } });
        const statement = {
            where: { role: { name: { eq: 'admin' } } },
        };
        await repo.paginate({ queryStatement: statement });
        const contextAfterFirstCall = repo
            .relationsContext;
        expect(contextAfterFirstCall).toBeDefined();
        await repo.paginate({ queryStatement: statement });
        const contextAfterSecondCall = repo
            .relationsContext;
        // The weak version of this guard only checked `toBeDefined()` after two
        // calls — that passes even if the context were RE-DERIVED (a fresh object)
        // on every call, which would defeat the whole point of caching (re-reading
        // `db._.relations` on every query). Reference identity across calls is the
        // only assertion that actually proves a SINGLE derivation.
        expect(contextAfterSecondCall).toBe(contextAfterFirstCall);
    });
    it('column-only where still compiles without any relations registry (regression guard)', async () => {
        const { repo, db } = createRepo({ rows: [], countResult: 0 });
        // NO db._ at all — plain mock connection.
        await expect(repo.paginate({ queryStatement: { where: { name: { eq: 'Ana' } } } })).resolves.toEqual({ total: 0, count: 0, rows: [] });
        // Second $count = the filtered count carrying the column-only where.
        expect(db.$count.mock.calls[1][1]).toBeDefined();
    });
});
// ────────────────────────────────────────────────────────────────────
// Order-by-relation dot-path join derivation (F4 round1, MERGE-BLOCKING).
//
// `relationJoins` (consumed by `buildCoreFallbackSelect`/`resolveColumn` for
// the order-by-relation / aggregation core-builder fallback) defaults to `{}`
// and is populated by NOTHING in production — `order: [{ field: 'role.name' }]`
// used to throw the OPAQUE `Unknown relation "role"...` at query time, on
// every generated module with a sortable to-one relation column (the
// frontend data-table emits exactly that DSL shape on a relation column
// header click). Fixed by lazily deriving join descriptors from the SAME
// processed relations registry `resolveRelationsContext()` already reads
// (`db._.relations[queryKey].relations`), mirroring that method's
// cache-and-precedence rules.
// ────────────────────────────────────────────────────────────────────
describe('order-by-relation dot-path resolves a join from the relations registry (ITEM 1, F4 round1)', () => {
    const historyEntries = (0, pg_core_1.pgTable)('history_entries', {
        id: (0, pg_core_1.uuid)('id').primaryKey(),
        stampedId: (0, pg_core_1.uuid)('stamped_id'),
        note: (0, pg_core_1.text)('note'),
    });
    // Harvest the PROCESSED TablesRelationalConfig exactly as a live connection
    // carries it — same pattern as the relations-context harvest above, plus a
    // to-MANY relation (`historyEntries`) to exercise the descriptive-error path.
    const relationsDef = (0, drizzle_orm_1.defineRelations)({ stamped, roles, historyEntries }, (r) => ({
        stamped: {
            role: r.one.roles({ from: r.stamped.roleId, to: r.roles.id }),
            historyEntries: r.many.historyEntries({
                from: r.stamped.id,
                to: r.historyEntries.stampedId,
            }),
        },
    }));
    const harvestDb = (0, node_postgres_1.drizzle)({
        client: new pg_1.Pool({ host: 'localhost', port: 1 }),
        schema: { stamped, roles, historyEntries },
        relations: relationsDef,
    });
    const processedRelations = harvestDb._.relations;
    it('compiles a join and orders by the to-one relation column instead of throwing (production repro)', async () => {
        const orderedRows = [{ id: UUID_A, name: 'Ana', roleId: UUID_A }];
        const { repo, db, builderCalls } = createRepo({ builderResult: orderedRows });
        Object.assign(db, { _: { relations: processedRelations } });
        // relationJoins is the untouched default ({}) — NOTHING pre-wires it here,
        // reproducing the exact production shape (`DrizzleRepositoryBase.relationJoins = {}`).
        const result = await repo.get({
            queryStatement: {
                order: [
                    { field: 'role.name', dir: 'asc' },
                    { field: 'id', dir: 'desc' },
                ],
            },
        });
        expect(result).toEqual(orderedRows);
        expect(builderCalls.leftJoin).toHaveLength(1);
        const [joinedTable, joinCondition] = builderCalls.leftJoin[0];
        expect(joinedTable).toBe(roles);
        expect(joinCondition).toBeDefined();
        expect(builderCalls.orderBy).toHaveLength(1);
    });
    it('rejects a dot-path naming a to-MANY relation with a descriptive error, not the opaque "Unknown relation"', async () => {
        const { repo, db } = createRepo({ builderResult: [] });
        Object.assign(db, { _: { relations: processedRelations } });
        await expect(repo.get({
            queryStatement: { order: [{ field: 'historyEntries.note', dir: 'asc' }] },
        })).rejects.toThrow(/to-MANY relation.*historyEntries/);
    });
    it('STILL rejects a to-MANY dot-path with the descriptive error on a WARM cache (F4 round2, ITEM 1 anti-theater)', async () => {
        // Same repo INSTANCE serves both queries — the first call (to-ONE order)
        // populates `relationJoins`, exactly reproducing production traffic
        // (order-by-role, then later order-by-historyEntries on the same
        // long-lived repository). Before the fix, `resolveRelationJoins` short-
        // circuited on the now-non-empty cache BEFORE `assertJoinableRelations`
        // ever ran, so this SECOND call fell through to the opaque core-fallback
        // "Unknown relation" error instead of the descriptive one.
        const { repo, db } = createRepo({ builderResult: [{ id: UUID_A, name: 'Ana' }] });
        Object.assign(db, { _: { relations: processedRelations } });
        await repo.get({ queryStatement: { order: [{ field: 'role.name', dir: 'asc' }] } });
        expect(Object.keys(repo.relationJoins)
            .length).toBeGreaterThan(0);
        await expect(repo.get({
            queryStatement: { order: [{ field: 'historyEntries.note', dir: 'asc' }] },
        })).rejects.toThrow(/to-MANY relation.*historyEntries/);
    });
    it('column-only order (no dot-path) still resolves via RQB without touching the relations registry', async () => {
        const { repo, db } = createRepo({ rows: [{ id: UUID_A, name: 'Ana' }] });
        // NO db._ at all — plain mock connection.
        const result = await repo.get({
            queryStatement: { order: [{ field: 'name', dir: 'asc' }] },
        });
        expect(result).toEqual([{ id: UUID_A, name: 'Ana' }]);
        expect(db.query.stamped.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
    });
    it('derives relationJoins ONCE and caches it on the repository (reference identity, F4 round1 ITEM 5c)', async () => {
        const { repo, db } = createRepo({ builderResult: [{ id: UUID_A, name: 'Ana' }] });
        Object.assign(db, { _: { relations: processedRelations } });
        await repo.get({ queryStatement: { order: [{ field: 'role.name', dir: 'asc' }] } });
        const joinsAfterFirstCall = repo
            .relationJoins;
        expect(Object.keys(joinsAfterFirstCall).length).toBeGreaterThan(0);
        await repo.get({ queryStatement: { order: [{ field: 'role.name', dir: 'asc' }] } });
        const joinsAfterSecondCall = repo
            .relationJoins;
        // Same rationale as the relationsContext guard above: `toBeDefined`/
        // non-empty alone would pass even if `resolveRelationJoins` rebuilt the
        // map from `db._.relations` on every query. Reference identity proves the
        // SECOND call reused the cached map instead of re-deriving it.
        expect(joinsAfterSecondCall).toBe(joinsAfterFirstCall);
    });
});
// ────────────────────────────────────────────────────────────────────
// Composite-column FK guard (F4 round2, ITEM 3).
//
// `DrizzleRelationJoin` carries exactly ONE source/target column pair.
// `resolveRelationJoins` used to silently truncate `sourceColumns`/
// `targetColumns` to their FIRST entry (`[0]`) with no length check —
// unreachable today (every generated to-one relation is single-column) but
// wrong-by-design: a composite (multi-column) foreign key would compile a
// join on only PART of the constraint, matching the wrong row instead of
// failing loudly. Synthesized directly (no real Drizzle schema declares a
// composite to-one FK yet) to exercise the guard.
// ────────────────────────────────────────────────────────────────────
describe('composite-column FK guard in resolveRelationJoins (F4 round2, ITEM 3)', () => {
    it('rejects a to-ONE relation backed by a composite (multi-column) foreign key with a descriptive error', async () => {
        const { repo, db } = createRepo({ builderResult: [] });
        Object.assign(db, {
            _: {
                relations: {
                    stamped: {
                        relations: {
                            compositeRel: {
                                relationType: 'one',
                                sourceColumns: [stamped.roleId, stamped.id],
                                targetColumns: [roles.id, roles.name],
                                targetTable: roles,
                            },
                        },
                    },
                },
            },
        });
        await expect(repo.get({
            queryStatement: { order: [{ field: 'compositeRel.name', dir: 'asc' }] },
        })).rejects.toThrow(/compositeRel.*composite.*foreign key/i);
    });
});
// ────────────────────────────────────────────────────────────────────
// Masked-property query guard wired through every hook (guard-masked-properties-in-query-dsl,
// task 5.1). One assertion per PUBLIC OPERATION, each of which invokes exactly one hook — except
// `paginate`, which invokes TWO (`countStatementPaginateHook` on the constraint-only statement,
// BEFORE `composeStatementPaginateHook` on the merged one). A constraint-only vs
// queryStatement-only split does NOT by itself isolate which of the two caught it: the merged
// statement reaches the second hook either way, so each paginate test STUBS the sibling hook to a
// pass-through and asserts it was never reached. Also covers task 5.3's merge boundary.
// ────────────────────────────────────────────────────────────────────
describe('masked-property query guard — wired through every hook (guard-masked-properties-in-query-dsl)', () => {
    const maskedSchema = [
        { name: 'id', type: 'id', nullable: false },
        { name: 'secretField', type: 'secret', nullable: true },
    ];
    beforeEach(() => {
        (0, masked_property_registry_1.registerMaskedPropertySchemas)({ TestAggregate: maskedSchema });
    });
    afterAll(() => {
        (0, masked_property_registry_1.registerMaskedPropertySchemas)({});
    });
    it('find() rejects via composeStatementFindHook', async () => {
        const { repo } = createRepo();
        await expect(repo.find({ queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('findById() rejects via composeStatementFindByIdHook', async () => {
        const { repo } = createRepo();
        await expect(repo.findById(UUID_A, { constraint: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('get() rejects via composeStatementGetHook', async () => {
        const { repo } = createRepo();
        await expect(repo.get({ queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('count() rejects via composeStatementCountHook', async () => {
        const { repo } = createRepo();
        await expect(repo.count({ queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('max() rejects via composeStatementMaxHook', async () => {
        const { repo } = createRepo();
        await expect(repo.max('id', { queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('min() rejects via composeStatementMinHook', async () => {
        const { repo } = createRepo();
        await expect(repo.min('id', { queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('sum() rejects via composeStatementSumHook', async () => {
        const { repo } = createRepo();
        await expect(repo.sum('id', { queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('paginate() rejects via countStatementPaginateHook, in ISOLATION from the compose hook', async () => {
        const { repo, db } = createRepo();
        // The compose hook is neutralized so ONLY the count hook can produce the rejection. Without
        // this stub the assertion is not discriminating: measured with the count hook reverted to a
        // no-op, the call still rejected — with a `DrizzleError` from `executeCount` choking on a
        // column the fixture table does not have, which an `instanceof` on the guard error then
        // reported as a failure for an unrelated reason. Stubbing the sibling hook pins the count hook
        // itself, and `not.toHaveBeenCalled()` proves it fired FIRST and aborted before any SQL.
        const composeSpy = jest
            .spyOn(repo, 'composeStatementPaginateHook')
            .mockImplementation((queryStatement, handlerMeta) => ({ queryStatement, handlerMeta }));
        await expect(repo.paginate({ constraint: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(composeSpy).not.toHaveBeenCalled();
        expect(db.$count).not.toHaveBeenCalled();
    });
    it('paginate() rejects via composeStatementPaginateHook, in ISOLATION from the count hook', async () => {
        const { repo, db } = createRepo();
        // Mirror image: the count hook is neutralized, so only `composeStatementPaginateHook` can
        // reject the merged statement.
        jest
            .spyOn(repo, 'countStatementPaginateHook')
            .mockImplementation((queryStatement, handlerMeta) => ({ queryStatement, handlerMeta }));
        await expect(repo.paginate({ queryStatement: { where: { secretField: { eq: 'x' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        // The count hook's own statement is constraint-only ({}), so its `executeCount` DID run;
        // what must not have run is the merged read.
        expect(db.query.stamped.findMany).not.toHaveBeenCalled();
    });
    // The `column` argument of max/min/sum is NOT part of the statement the compose hook inspects:
    // `executeAggregate` synthesizes `aggregation: { fields: [{ fn, field: column }] }` AFTER the
    // hook already ran. Measured before this guard existed: `max('secretField')` resolved without
    // throwing and the RAW stored value reached `coerceAggregateNumber`, which only hid it because
    // `Number('<value>')` is NaN — a coincidence of coercion, not an access control.
    it('max() rejects a masked COLUMN argument even when the statement itself is clean', async () => {
        const { repo } = createRepo({ builderResult: [{ value: 'raw-secret-value' }] });
        await expect(repo.max('secretField')).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('min() rejects a masked COLUMN argument even when the statement itself is clean', async () => {
        const { repo } = createRepo({ builderResult: [{ value: 'raw-secret-value' }] });
        await expect(repo.min('secretField')).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('sum() rejects a masked COLUMN argument even when the statement itself is clean', async () => {
        const { repo } = createRepo({ builderResult: [{ value: 'raw-secret-value' }] });
        await expect(repo.sum('secretField')).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
    });
    it('max() on an UNMASKED column still executes', async () => {
        const { repo } = createRepo({ builderResult: [{ value: '7' }] });
        await expect(repo.max('id')).resolves.toBe(7);
    });
    it('max() on a masked column is allowed under an exemption naming it', async () => {
        const { repo } = createRepo({ builderResult: [{ value: '7' }] });
        const exemption = (0, masked_property_exemption_1.unsafeAllowMaskedPropertyQuery)({
            aggregate: 'TestAggregate',
            properties: ['secretField'],
            reason: 'aggregate-column exemption under test',
        });
        await expect(repo.max('secretField', { exemption })).resolves.toBe(7);
    });
    // ── write paths ──────────────────────────────────────────────────────────────
    // All five write operations that accept a wire-reachable `queryStatement`/`constraint`:
    // `updateById`, `update`, `updateAndIncrement`, `deleteById`, `delete`. Measured before this
    // guard: `updateById` gave a clean binary oracle (200 on a prefix hit, 404 on a miss) through
    // `constraint` alone, and `update` COMMITTED the row before the guarded read returned 403 — a
    // two-step extraction oracle plus an irreversible mutation on a request that reports failure.
    // Each test also asserts NO SQL ran, which is the data-integrity half and the reason no
    // generated handler needs reordering.
    it('updateById() rejects a masked reference in constraint BEFORE any SQL runs', async () => {
        const { repo, db } = createRepo();
        await expect(repo.updateById({ id: UUID_A, name: 'New' }, { constraint: { where: { secretField: { iLike: 'sent%' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.query.stamped.findFirst).not.toHaveBeenCalled();
        expect(db.update).not.toHaveBeenCalled();
    });
    it('update() rejects a masked reference BEFORE any SQL runs — the row is never mutated', async () => {
        const { repo, db } = createRepo();
        await expect(repo.update({ id: UUID_A, name: 'New' }, { queryStatement: { where: { secretField: { iLike: 'sent%' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.update).not.toHaveBeenCalled();
        expect(db.query.stamped.findMany).not.toHaveBeenCalled();
    });
    it('update() rejects a masked reference arriving ONLY in constraint', async () => {
        const { repo, db } = createRepo();
        await expect(repo.update({ id: UUID_A, name: 'New' }, {
            queryStatement: { where: { id: { eq: UUID_A } } },
            constraint: { where: { secretField: { iLike: 'sent%' } } },
        })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.update).not.toHaveBeenCalled();
    });
    it('delete() rejects a masked reference BEFORE any SQL runs', async () => {
        const { repo, db } = createRepo();
        await expect(repo.delete({ queryStatement: { where: { secretField: { iLike: 'sent%' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.delete).not.toHaveBeenCalled();
    });
    it('deleteById() rejects a masked reference in constraint BEFORE any SQL runs — nothing is deleted', async () => {
        const { repo, db } = createRepo();
        await expect(repo.deleteById(UUID_A, { constraint: { where: { secretField: { iLike: 'sent%' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.query.stamped.findFirst).not.toHaveBeenCalled();
        expect(db.delete).not.toHaveBeenCalled();
    });
    it('updateAndIncrement() rejects a masked reference BEFORE any SQL runs — the row is never mutated', async () => {
        const { repo, db } = createRepo();
        await expect(repo.updateAndIncrement({ id: UUID_A, name: 'New' }, { queryStatement: { where: { secretField: { iLike: 'sent%' } } } })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.update).not.toHaveBeenCalled();
        expect(db.query.stamped.findMany).not.toHaveBeenCalled();
    });
    it('updateAndIncrement() rejects a masked reference arriving ONLY in constraint', async () => {
        const { repo, db } = createRepo();
        await expect(repo.updateAndIncrement({ id: UUID_A, name: 'New' }, {
            queryStatement: { where: { id: { eq: UUID_A } } },
            constraint: { where: { secretField: { iLike: 'sent%' } } },
        })).rejects.toBeInstanceOf(masked_property_query_error_1.MaskedPropertyQueryError);
        expect(db.update).not.toHaveBeenCalled();
    });
    it('an unmasked deleteById still executes normally (no false positive)', async () => {
        const { repo, db } = createRepo({ row: { id: UUID_A }, builderResult: [{ id: UUID_A }] });
        await repo.deleteById(UUID_A);
        expect(db.delete).toHaveBeenCalledTimes(1);
    });
    it('an unmasked update still executes normally (no false positive on the write path)', async () => {
        const { repo, db } = createRepo({ builderResult: [{ id: UUID_A, name: 'New' }] });
        await repo.update({ id: UUID_A, name: 'New' }, { queryStatement: { where: { id: { eq: UUID_A } } } });
        expect(db.update).toHaveBeenCalledTimes(1);
    });
    it('an unmasked query still executes normally (no false positive)', async () => {
        const { repo } = createRepo({ rows: [{ id: UUID_A }], countResult: 1 });
        await expect(repo.get({ queryStatement: { where: { id: { eq: UUID_A } } } })).resolves.toEqual([
            { id: UUID_A },
        ]);
    });
    it('an exemption naming the property lets the read through', async () => {
        const { repo } = createRepo({ row: { id: UUID_A, secretField: 'raw' } });
        const exemption = (0, masked_property_exemption_1.unsafeAllowMaskedPropertyQuery)({
            aggregate: 'TestAggregate',
            properties: ['secretField'],
            reason: 'test exemption',
        });
        await expect(repo.find({
            queryStatement: { where: { secretField: { eq: 'x' } } },
            exemption,
        })).resolves.toEqual({ id: UUID_A, secretField: 'raw' });
    });
});
//# sourceMappingURL=drizzle-catalyst.repository.spec.js.map