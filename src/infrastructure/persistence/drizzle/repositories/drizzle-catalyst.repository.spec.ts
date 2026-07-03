import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { pgTable, primaryKey, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { AuroraQueryStatement } from '../../../../domain/persistence/aurora-query-dsl';
import { DrizzleCriteria } from '../drizzle.criteria';
import { DrizzleCatalystRepository } from './drizzle-catalyst.repository';

// ────────────────────────────────────────────────────────────────────
// Fixtures — a table WITH createdAt/updatedAt columns (models are declared
// timestamps:false so the repository must hand-stamp) and one WITHOUT them.
// ────────────────────────────────────────────────────────────────────
const stamped = pgTable('stamped', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  roleId: uuid('role_id'),
  createdAt: timestamp('created_at'),
  updatedAt: timestamp('updated_at'),
});

const bare = pgTable('bare', {
  id: uuid('id').primaryKey(),
  name: text('name'),
});

/** Join target for the core-builder fallback tests (ITEM 1 / ITEM 7). */
const roles = pgTable('roles', {
  id: uuid('id').primaryKey(),
  name: text('name'),
});

interface MockModel {
  id: string;
  name: string;
}

class TestRepository extends DrizzleCatalystRepository<MockModel> {}

function createThenableBuilder(result: unknown) {
  const calls: Record<string, unknown[][]> = {};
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
    values: (...args: unknown[]) => record('values', args),
    set: (...args: unknown[]) => record('set', args),
    onConflictDoUpdate: (...args: unknown[]) => record('onConflictDoUpdate', args),
    onConflictDoNothing: (...args: unknown[]) => record('onConflictDoNothing', args),
    returning: (...args: unknown[]) => record('returning', args),
    then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return { builder, calls };
}

function createRepo({
  table = stamped as unknown,
  queryKey = 'stamped',
  rows = [] as unknown[],
  row = null as unknown,
  countResult = 0,
  builderResult = [] as unknown,
} = {}) {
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
    criteria: new DrizzleCriteria(),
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

      const [data] = builderCalls.values[0] as [Record<string, unknown>];
      expect(typeof data.createdAt).toBe('string');
      expect(typeof data.updatedAt).toBe('string');
      // ISO-8601 stamps
      expect(() => new Date(data.createdAt as string)).not.toThrow();
    });

    it('updateById stamps only updatedAt', async () => {
      const { repo, builderCalls } = createRepo({
        row: { id: UUID_A, name: 'Old' },
        builderResult: [{ id: UUID_A }],
      });

      await repo.updateById({ id: UUID_A, name: 'New' });

      const [payload] = builderCalls.set[0] as [Record<string, unknown>];
      expect(typeof payload.updatedAt).toBe('string');
      expect(payload).not.toHaveProperty('createdAt');
    });

    it('upsert stamps updatedAt and keeps a caller-provided createdAt', async () => {
      const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });
      const providedCreatedAt = '2020-01-01T00:00:00.000Z';

      await repo.upsert({ id: UUID_A, name: 'Ana', createdAt: providedCreatedAt } as any);

      const [data] = builderCalls.values[0] as [Record<string, unknown>];
      expect(data.createdAt).toBe(providedCreatedAt);
      expect(typeof data.updatedAt).toBe('string');
      expect(data.updatedAt).not.toBe(providedCreatedAt);
    });

    it('upsert stamps createdAt when the caller does not provide one', async () => {
      const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });

      await repo.upsert({ id: UUID_A, name: 'Ana' });

      const [data] = builderCalls.values[0] as [Record<string, unknown>];
      expect(typeof data.createdAt).toBe('string');
    });

    it('upsert excludes the stamped createdAt and the conflict-target column from the ON CONFLICT SET payload', async () => {
      const { repo, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });

      await repo.upsert({ id: UUID_A, name: 'Ana' });

      // createdAt/id still travel in `values` (for the insert branch) but
      // must never rewrite an existing row's createdAt or conflict key.
      const [data] = builderCalls.values[0] as [Record<string, unknown>];
      expect(data).toHaveProperty('createdAt');
      expect(data).toHaveProperty('id', UUID_A);

      const [conflictConfig] = builderCalls.onConflictDoUpdate[0] as [Record<string, unknown>];
      const set = conflictConfig.set as Record<string, unknown>;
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

      const [data] = builderCalls.values[0] as [Record<string, unknown>];
      expect(data).not.toHaveProperty('createdAt');
      expect(data).not.toHaveProperty('updatedAt');
    });

    it('insert (bulk) stamps every row', async () => {
      const { repo, builderCalls } = createRepo({ builderResult: [{ id: '1' }, { id: '2' }] });

      await repo.insert([
        { id: '1', name: 'a' },
        { id: '2', name: 'b' },
      ]);

      const [data] = builderCalls.values[0] as [Record<string, unknown>[]];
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

      await expect(repo.create({ id: UUID_A, name: 'Ana' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('updateById throws NotFoundException for a missing row', async () => {
      const { repo } = createRepo({ row: null });

      await expect(repo.updateById({ id: UUID_A })).rejects.toBeInstanceOf(NotFoundException);
    });

    // ITEM 3 pin: an explicit empty `findArguments` compiles an empty where —
    // the pre-check `findFirst` still matches (mocked to return a row), so
    // NotFoundException never fires, and the write reaches the last line of
    // defense in `executeUpdate` (`assertWhereSqlPresent`) with `whereSql`
    // undefined and `allowNoWhere` false (updateById never threads `allRows`).
    it('updateById({...}, { findArguments: {} }) hits assertWhereSqlPresent, not NotFoundException', async () => {
      const { repo, db } = createRepo({ row: { id: UUID_A, name: 'Old' } });

      await expect(
        repo.updateById({ id: UUID_A, name: 'New' }, { findArguments: {} }),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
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
      await expect(repo.deleteById(undefined)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
      expect(db.delete).not.toHaveBeenCalled();
    });

    it('deleteById(undefined, { findArguments: {} }) hits assertWhereSqlPresent, not NotFoundException', async () => {
      const { repo, db } = createRepo({ row: { id: UUID_A, name: 'Ana' } });

      await expect(
        repo.deleteById(undefined, { findArguments: {} }),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
      expect(db.delete).not.toHaveBeenCalled();
    });
  });

  describe('bulk write guards — empty where / allRows escape hatch (ITEM 1)', () => {
    it('rejects an update without a where statement', async () => {
      const { repo } = createRepo();

      await expect(repo.update({ id: UUID_A, name: 'X' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    // ITEM 4: the plain `update()` guard message was copy-pasted from
    // `updateAndIncrement()`'s wording ("To increment multiple records...").
    // `update()` never increments anything — reword to say "update".
    it('rejects an update without a where statement with an "update" (not "increment") message', async () => {
      const { repo } = createRepo();

      await expect(repo.update({ id: UUID_A, name: 'X' })).rejects.toThrow(
        'To update multiple records, you must define a where statement else use allRows: true, property in updateOptions',
      );
    });

    // Security regression pin: `where: {}` is truthy in JS — a `!queryStatement.where`
    // guard alone lets it slip through and compile to `.where(undefined)`,
    // which drizzle-orm executes as an unconditional full-table UPDATE.
    it('rejects an update with an empty where object the same way as a missing where', async () => {
      const { repo, db } = createRepo();

      await expect(
        repo.update({ id: UUID_A, name: 'X' }, { queryStatement: { where: {} } }),
      ).rejects.toBeInstanceOf(BadRequestException);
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

      await expect(
        repo.updateAndIncrement({ id: UUID_A, name: 5 } as any, {
          queryStatement: { where: {} },
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('allows an increment with no where statement when allRows: true is set', async () => {
      const { repo, db, builderCalls } = createRepo({ builderResult: [{ id: UUID_A }] });

      await repo.updateAndIncrement({ id: UUID_A, name: 5 } as any, {
        updateAndIncrementOptions: { allRows: true },
      });

      expect(db.update).toHaveBeenCalledWith(stamped);
      expect(builderCalls.set).toHaveLength(1);
    });

    it('rejects a delete without a where statement', async () => {
      const { repo } = createRepo();

      await expect(repo.delete()).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a delete with an empty where object the same way as a missing where', async () => {
      const { repo, db } = createRepo();

      await expect(repo.delete({ queryStatement: { where: {} } })).rejects.toBeInstanceOf(
        BadRequestException,
      );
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
        } as any,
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
        } as any,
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
const coded = pgTable('coded', {
  code: varchar('code').primaryKey(),
  name: text('name'),
  roleId: uuid('role_id'),
});

const membership = pgTable(
  'membership',
  {
    userId: uuid('user_id'),
    roleId: uuid('role_id'),
    note: text('note'),
  },
  (table) => [primaryKey({ columns: [table.userId, table.roleId] })],
);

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

    const statement: AuroraQueryStatement = {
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
    const flatRows = [
      { userId: UUID_A, roleId: UUID_B, note: 'x' },
    ];
    const relatedRows = [
      { userId: UUID_A, roleId: UUID_B, role: { id: UUID_B, name: 'admin' } },
    ];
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

    const statement: AuroraQueryStatement = {
      order: [{ field: 'role.name', dir: 'asc' }],
      relations: { role: true },
    };
    const result = await repo.get({ queryStatement: statement });

    expect(db.query.membership.findMany).toHaveBeenCalledTimes(1);
    const findManyConfig = (db.query.membership.findMany as jest.Mock).mock.calls[0][0];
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

    const statement: AuroraQueryStatement = {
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
