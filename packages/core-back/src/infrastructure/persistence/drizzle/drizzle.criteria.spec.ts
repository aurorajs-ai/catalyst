import { defineRelations } from 'drizzle-orm';
import { numeric, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import {
  QueryDslError,
  QueryStatement,
} from '../../../domain/persistence/query-dsl/index.js';
import {
  DrizzleCoreFallbackTranslation,
  DrizzleCriteria,
  DrizzleRqbTranslation,
} from './drizzle.criteria.js';

// ────────────────────────────────────────────────────────────────────
// Fixtures — real (unconnected) pg-core table definitions, so eq/asc/desc/
// avg/count build real drizzle-orm SQL fragments we can introspect. No live
// Postgres involved (mirrors how sequelize-catalyst.repository.spec.ts mocks
// the model, not a real connection).
// ────────────────────────────────────────────────────────────────────
const roles = pgTable('roles', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  level: numeric('level'),
});

const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  roleId: uuid('role_id'),
});

/** Native Postgres array column — the documented scope of `contains`/`overlap` (design.md D2/D3: "para arrays PG"). */
const products = pgTable('products', {
  id: uuid('id').primaryKey(),
  tags: text('tags').array(),
});

/** Narrows a drizzle Column-shaped chunk down to just its identity (table + name). */
function toColumnRef(chunk: unknown): { table: unknown; name: string } | undefined {
  if (typeof chunk !== 'object' || chunk === null || !('table' in chunk) || !('name' in chunk)) {
    return undefined;
  }
  return { table: (chunk as { table: unknown }).table, name: (chunk as { name: string }).name };
}

/** Pulls the first Column-shaped chunk (has `table` + `name`) out of a drizzle SQL wrapper, recursing into nested SQL. */
function findColumnRef(sqlWrapper: unknown): { table: unknown; name: string } | undefined {
  const chunks = (sqlWrapper as { queryChunks?: unknown[] }).queryChunks ?? [];
  for (const chunk of chunks) {
    const ref = toColumnRef(chunk);
    if (ref) return ref;
    if (typeof chunk === 'object' && chunk !== null && 'queryChunks' in chunk) {
      const nested = findColumnRef(chunk);
      if (nested) return nested;
    }
  }
  return undefined;
}

/** Pulls every Column-shaped chunk (used for binary conditions like `eq(a, b)`). */
function findColumnRefs(sqlWrapper: unknown): { table: unknown; name: string }[] {
  const chunks = (sqlWrapper as { queryChunks?: unknown[] }).queryChunks ?? [];
  return chunks
    .map(toColumnRef)
    .filter((ref): ref is { table: unknown; name: string } => ref !== undefined);
}

function createMockCoreBuilder() {
  const calls: Record<string, unknown[][]> = {
    select: [],
    from: [],
    leftJoin: [],
    where: [],
    orderBy: [],
    groupBy: [],
    limit: [],
    offset: [],
  };

  const builder: any = {
    select: (...args: unknown[]) => (calls.select.push(args), builder),
    from: (...args: unknown[]) => (calls.from.push(args), builder),
    leftJoin: (...args: unknown[]) => (calls.leftJoin.push(args), builder),
    where: (...args: unknown[]) => (calls.where.push(args), builder),
    orderBy: (...args: unknown[]) => (calls.orderBy.push(args), builder),
    groupBy: (...args: unknown[]) => (calls.groupBy.push(args), builder),
    limit: (...args: unknown[]) => (calls.limit.push(args), builder),
    offset: (...args: unknown[]) => (calls.offset.push(args), builder),
  };

  return { builder, calls };
}

describe('DrizzleCriteria', () => {
  let criteria: DrizzleCriteria;

  beforeEach(() => {
    criteria = new DrizzleCriteria();
  });

  describe('operator translation (Aurora → RQB v2, identity-like rename)', () => {
    it('maps every Aurora where operator to its RQB v2 equivalent', () => {
      const dsl: QueryStatement = {
        where: {
          a: { iLike: '%x%' },
          b: { eq: 1 },
          c: { ne: 2 },
          d: { gt: 3 },
          e: { gte: 4 },
          f: { lt: 5 },
          g: { lte: 6 },
          h: { in: [1, 2] },
          i: { notIn: [3, 4] },
          j: { between: [1, 10] },
          k: { isNull: true },
          l: { contains: ['vip'] },
          m: { overlap: ['eu', 'us'] },
        },
      };

      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;

      expect(translated.engine).toBe('rqb');
      // RQB v2 RelationsFieldFilter grammar: `in`/`notIn` (not inArray), no
      // `between` leaf (decomposed to gte+lte), arrayContains/arrayOverlaps.
      expect(translated.where).toEqual({
        a: { ilike: '%x%' },
        b: { eq: 1 },
        c: { ne: 2 },
        d: { gt: 3 },
        e: { gte: 4 },
        f: { lt: 5 },
        g: { lte: 6 },
        h: { in: [1, 2] },
        i: { notIn: [3, 4] },
        j: { gte: 1, lte: 10 },
        k: { isNull: true },
        l: { arrayContains: ['vip'] },
        m: { arrayOverlaps: ['eu', 'us'] },
      });
    });

    it('maps isNull: false to the RQB isNotNull operator', () => {
      const dsl: QueryStatement = { where: { active: { isNull: false } } };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({ active: { isNotNull: true } });
    });

    it('maps the and/or/not logical connectors to the UPPERCASE RQB v2 connectors', () => {
      const dsl: QueryStatement = {
        where: {
          and: [{ name: { eq: 'x' } }, { not: { active: { isNull: true } } }],
          or: [{ name: { eq: 'y' } }],
        },
      };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      // RQB v2 RelationsFilterCommons declares AND/OR/NOT in uppercase;
      // lowercase keys are rejected at runtime by relationsFilterToSQL.
      expect(translated.where).toEqual({
        AND: [{ name: { eq: 'x' } }, { NOT: { active: { isNull: true } } }],
        OR: [{ name: { eq: 'y' } }],
      });
    });
  });

  describe('relation key inside where is an EXISTS parent filter', () => {
    it('translates a nested relation where without filtering-vs-shaping confusion', () => {
      const dsl: QueryStatement = {
        where: { role: { name: { iLike: '%admin%' } } },
      };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      // The relation key ("role") is preserved as-is: RQB v2 treats a relation
      // key inside `where` as an EXISTS filter natively (verified in the SPIKE).
      expect(translated.where).toEqual({ role: { name: { ilike: '%admin%' } } });
    });
  });

  describe('relations node shapes children without filtering parents', () => {
    it('translates the relations block into RQB v2 `with`, preserving shape-only semantics', () => {
      const dsl: QueryStatement = {
        relations: {
          role: {
            where: { active: { eq: true } },
            order: [{ field: 'name', dir: 'asc' }],
            limit: 10,
            offset: 0,
            relations: { permissions: true },
          },
          tags: true,
        },
      };

      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;

      expect(translated.with).toEqual({
        role: {
          where: { active: { eq: true } },
          orderBy: { name: 'asc' },
          limit: 10,
          offset: 0,
          with: { permissions: true },
        },
        tags: true,
      });
    });
  });

  describe('mergeQueryConstraintStatement ANDs query + constraint', () => {
    it('combines both where trees under a logical AND when both are present', () => {
      const query: QueryStatement = { where: { name: { eq: 'x' } }, limit: 10 };
      const constraint: QueryStatement = { where: { tenantId: { eq: 't1' } } };

      const merged = criteria.mergeQueryConstraintStatement(
        query,
        constraint,
      ) as QueryStatement;

      expect(merged.where).toEqual({
        and: [{ name: { eq: 'x' } }, { tenantId: { eq: 't1' } }],
      });
      expect(merged.limit).toBe(10);
    });

    it('keeps the single where clause when only one side provides it', () => {
      const query: QueryStatement = { where: { name: { eq: 'x' } } };
      const constraint: QueryStatement = {};

      const merged = criteria.mergeQueryConstraintStatement(
        query,
        constraint,
      ) as QueryStatement;

      expect(merged.where).toEqual({ name: { eq: 'x' } });
    });

    it('deep-merges relations from both sides instead of the constraint replacing the query relations', () => {
      const query: QueryStatement = { relations: { role: true } };
      const constraint: QueryStatement = { relations: { tags: true } };

      const merged = criteria.mergeQueryConstraintStatement(
        query,
        constraint,
      ) as QueryStatement;

      // A shallow `{ ...query, ...constraint }` spread would drop `role`
      // entirely (constraint.relations wholesale-replaces query.relations).
      expect(merged.relations).toEqual({ role: true, tags: true });
    });

    it('does not AND-wrap when one side has an explicit empty where object', () => {
      const query: QueryStatement = { where: {} };
      const constraint: QueryStatement = { where: { name: { eq: 'x' } } };

      const merged = criteria.mergeQueryConstraintStatement(
        query,
        constraint,
      ) as QueryStatement;

      // `{}` is truthy in JS — a naive `query.where && constraint.where` gate
      // would still AND-wrap, emitting the nonsensical `{ and: [{}, x] }`.
      expect(merged.where).toEqual({ name: { eq: 'x' } });
    });

    it('turns a client relation "true" into the object node the constraint adds (D5, i18n-table-through-relations)', () => {
      // The list client sends `relations: { country: true }`; the generated
      // read handler's nested `add()` writes an object node with a filtered
      // `countryI18n` companion under the SAME relation name. The merge must
      // keep the load (not drop `country`) and must not let the client's
      // `true` win over the server's object.
      const query: QueryStatement = { relations: { country: true } };
      const constraint: QueryStatement = {
        relations: {
          country: { relations: { countryI18n: { where: { langId: { eq: 'en-id' } } } } },
        },
      };

      const merged = criteria.mergeQueryConstraintStatement(
        query,
        constraint,
      ) as QueryStatement;

      expect(merged.relations).toEqual({
        country: { relations: { countryI18n: { where: { langId: { eq: 'en-id' } } } } },
      });
    });
  });

  describe('ICriteria port contract (implements)', () => {
    it('delegates implements() to translate() after whitelist validation', () => {
      const dsl: QueryStatement = { where: { name: { eq: 'x' } } };
      const result = criteria.implements(dsl);
      expect(result).toEqual(criteria.translate(dsl));
    });

    // Pins the security boundary WIRING: `implements()` MUST run every
    // incoming statement through `QueryDslValidator.validate()` before
    // translating it. A regression that removes that call (e.g. inlines
    // `translate()` directly) would let an unwhitelisted operator reach SQL
    // compilation silently — this test fails loudly instead.
    it('rejects an unwhitelisted where operator by invoking the DSL validator', () => {
      const dsl = { where: { x: { bogusOperator: 1 } } } as unknown as QueryStatement;

      expect(() => criteria.implements(dsl)).toThrow(QueryDslError);
    });
  });

  describe('core select builder fallback — routing decision', () => {
    it('routes to the core engine when order references a relation column', () => {
      const dsl: QueryStatement = { order: [{ field: 'role.name', dir: 'asc' }] };
      const translated = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;
      expect(translated.engine).toBe('core');
      expect(translated.reason).toBe('order-by-relation');
    });

    it('routes to the core engine when an aggregation block is present', () => {
      const dsl: QueryStatement = {
        aggregation: { fields: [{ fn: 'avg', field: 'salary' }] },
      };
      const translated = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;
      expect(translated.engine).toBe('core');
      expect(translated.reason).toBe('aggregation');
    });

    it('stays on the rqb engine for a plain own-field order', () => {
      const dsl: QueryStatement = { order: [{ field: 'name', dir: 'desc' }] };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.engine).toBe('rqb');
      expect(translated.orderBy).toEqual({ name: 'desc' });
    });
  });

  describe('core select builder fallback — join + orderBy execution', () => {
    it('joins the relation and orders by its column via the core builder', () => {
      const dsl: QueryStatement = { order: [{ field: 'role.name', dir: 'asc' }] };
      const translation = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;

      const { builder, calls } = createMockCoreBuilder();
      criteria.buildCoreFallbackSelect(
        builder,
        users,
        {
          role: { table: roles, sourceColumn: users.roleId, targetColumn: roles.id },
        },
        translation,
      );

      expect(calls.from[0]).toEqual([users]);

      // leftJoin(roles, eq(users.roleId, roles.id))
      expect(calls.leftJoin).toHaveLength(1);
      const [joinedTable, joinCondition] = calls.leftJoin[0];
      expect(joinedTable).toBe(roles);
      const joinColumnRefs = findColumnRefs(joinCondition);
      expect(joinColumnRefs).toEqual([
        { table: users, name: 'role_id' },
        { table: roles, name: 'id' },
      ]);

      // orderBy(asc(roles.name))
      expect(calls.orderBy).toHaveLength(1);
      const [orderArg] = calls.orderBy[0];
      expect(findColumnRef(orderArg)).toEqual({ table: roles, name: 'name' });
    });

    it('selects explicit flat parent-table columns instead of a bare whole-row select', () => {
      const dsl: QueryStatement = { order: [{ field: 'role.name', dir: 'asc' }] };
      const translation = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;

      const { builder, calls } = createMockCoreBuilder();
      criteria.buildCoreFallbackSelect(
        builder,
        users,
        { role: { table: roles, sourceColumn: users.roleId, targetColumn: roles.id } },
        translation,
      );

      // A bare `db.select()` (no explicit columns) combined with `.leftJoin(...)`
      // makes real Drizzle return the table-keyed nested shape
      // (`{ users: {...}, roles: {...} }`), not the flat parent row shape the
      // RQB path returns. Selecting the base table's own columns explicitly
      // keeps the row shape flat and parent-only.
      expect(calls.select).toHaveLength(1);
      const [selection] = calls.select[0] as [Record<string, unknown>];
      expect(selection).toBeDefined();
      expect(selection.id).toBe(users.id);
      expect(selection.name).toBe(users.name);
      expect(selection.roleId).toBe(users.roleId);
      expect(Object.keys(selection)).toEqual(['id', 'name', 'roleId']);
    });

    it('throws when the fallback needs a relation join that was not supplied', () => {
      const dsl: QueryStatement = { order: [{ field: 'role.name', dir: 'asc' }] };
      const translation = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;
      const { builder } = createMockCoreBuilder();

      expect(() => criteria.buildCoreFallbackSelect(builder, users, {}, translation)).toThrow(
        /role/,
      );
    });
  });

  describe('core select builder fallback — aggregation execution', () => {
    it('groups by the requested field and selects the aggregate function over the target column', () => {
      const dsl: QueryStatement = {
        aggregation: {
          fields: [{ fn: 'avg', field: 'level', as: 'avgLevel' }],
          groupBy: ['id'],
        },
      };
      const translation = criteria.translate({ ...dsl }) as DrizzleCoreFallbackTranslation;

      const { builder, calls } = createMockCoreBuilder();
      criteria.buildCoreFallbackSelect(builder, roles, {}, translation);

      expect(calls.select).toHaveLength(1);
      const [selection] = calls.select[0] as [Record<string, unknown>];
      expect(Object.keys(selection)).toEqual(['id', 'avgLevel']);
      // A plain groupBy field is selected as the raw column itself (no aggregate wrapping).
      expect(selection.id).toBe(roles.id);
      expect(findColumnRef(selection.avgLevel)).toEqual({ table: roles, name: 'level' });

      expect(calls.groupBy).toHaveLength(1);
      expect(calls.groupBy[0][0]).toBe(roles.id);
    });
  });

  describe('contains/overlap operators compile through the real RQB v2 grammar (FIX 4 verification)', () => {
    // `arrayContains`/`arrayOverlaps` were suspected of being invalid RQB v2
    // filter leaf keys (like `inArray`, which IS rejected — RQB v2 uses `in`/
    // `notIn` instead, per the spike addendum). Verified FALSE by inspecting
    // `RelationFieldsFilterInternals` in `drizzle-orm/relations.d.cts`
    // (declares `arrayContains`/`arrayOverlaps`) and empirically here: these
    // tests compile the translated `where` through the REAL grammar
    // (`relationsFilterToSQL`, the same function `whereToSql`/`$count`/the
    // core-builder fallback use), not just asserting object shape equality.
    it('compiles `contains` to a real `@>` SQL condition against a native Postgres array column', () => {
      const dsl: QueryStatement = { where: { tags: { contains: ['vip'] } } };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({ tags: { arrayContains: ['vip'] } });

      const whereSql = criteria.whereToSql(products, translated.where);
      expect(whereSql).toBeDefined();
      expect(findColumnRef(whereSql)).toEqual({ table: products, name: 'tags' });
    });

    it('compiles `overlap` to a real `&&` SQL condition against a native Postgres array column', () => {
      const dsl: QueryStatement = { where: { tags: { overlap: ['eu', 'us'] } } };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({ tags: { arrayOverlaps: ['eu', 'us'] } });

      const whereSql = criteria.whereToSql(products, translated.where);
      expect(whereSql).toBeDefined();
      expect(findColumnRef(whereSql)).toEqual({ table: products, name: 'tags' });
    });
  });

  describe('contains/overlap scalar RHS normalization (ITEM 2)', () => {
    it('normalizes a scalar `contains` RHS to a single-element array before compiling to real SQL', () => {
      const dsl: QueryStatement = { where: { tags: { contains: 'vip' } } };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({ tags: { arrayContains: ['vip'] } });

      // Compiles through the REAL RQB v2 grammar, same as the array case —
      // PG's `@>` needs an array operand, so a bare scalar would bind wrong.
      const whereSql = criteria.whereToSql(products, translated.where);
      expect(whereSql).toBeDefined();
      expect(findColumnRef(whereSql)).toEqual({ table: products, name: 'tags' });
    });

    // NOTE: calls `translate()` directly, bypassing `QueryDslValidator` —
    // this alone does NOT prove a scalar `overlap` RHS is reachable in
    // production, where every statement is validated first via `implements()`.
    // Until ITEM 1 (validator symmetry), the validator rejected a scalar
    // `overlap` RHS, making this branch dead in practice. The load-bearing
    // proof is the `implements()` test right below.
    it('normalizes a scalar `overlap` RHS to a single-element array before compiling to real SQL (translate() only — see implements() test below for the reachable proof)', () => {
      const dsl = { where: { tags: { overlap: 'eu' } } } as unknown as QueryStatement;
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({ tags: { arrayOverlaps: ['eu'] } });

      const whereSql = criteria.whereToSql(products, translated.where);
      expect(whereSql).toBeDefined();
      expect(findColumnRef(whereSql)).toEqual({ table: products, name: 'tags' });
    });

    // ITEM 1 — the load-bearing proof: a scalar `overlap` RHS must survive
    // `QueryDslValidator` (via the public `implements()` port method,
    // exactly as every repository call reaches this class) AND compile to
    // real SQL — not just `translate()` called directly, which skips
    // validation entirely and would keep "passing" even if the validator
    // still rejected this shape.
    it('validates AND compiles a scalar `overlap` RHS through implements() — mirrors the already-accepted scalar `contains`', () => {
      const dsl: QueryStatement = { where: { tags: { overlap: 'eu' } } };

      const translated = criteria.implements(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({ tags: { arrayOverlaps: ['eu'] } });

      const whereSql = criteria.whereToSql(products, translated.where);
      expect(whereSql).toBeDefined();
      expect(findColumnRef(whereSql)).toEqual({ table: products, name: 'tags' });
    });

    it('leaves an array RHS unchanged for `contains`/`overlap`', () => {
      const dsl: QueryStatement = {
        where: { tags: { contains: ['vip', 'eu'] }, otherTags: { overlap: ['us', 'ca'] } },
      };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      expect(translated.where).toEqual({
        tags: { arrayContains: ['vip', 'eu'] },
        otherTags: { arrayOverlaps: ['us', 'ca'] },
      });
    });
  });

  describe('translateRelationNode strips undefined keys (ITEM 5)', () => {
    it('emits only the keys the relation node actually declares', () => {
      const dsl: QueryStatement = {
        relations: { role: { where: { active: { eq: true } } } },
      };
      const translated = criteria.translate(dsl) as DrizzleRqbTranslation;
      const roleNode = translated.with!.role as Record<string, unknown>;

      // A naive object-literal translation would emit `orderBy`/`limit`/
      // `offset`/`with` as own keys set to `undefined` — RQB v2's `with`
      // config walker must never see those keys at all.
      expect(Object.keys(roleNode)).toEqual(['where']);
      expect(roleNode).toEqual({ where: { active: { eq: true } } });
    });
  });

  describe('whereToSql — RQB filter object to SQL condition', () => {
    it('builds a SQL condition from a column-only filter', () => {
      const whereSql = criteria.whereToSql(users, { name: { ilike: '%x%' } });
      expect(whereSql).toBeDefined();
      expect(findColumnRef(whereSql)).toEqual({ table: users, name: 'name' });
    });

    it('builds an EXISTS SQL condition from a relation filter when the relations config is supplied', () => {
      const relationsConfig = defineRelations({ roles, users }, (r) => ({
        users: { role: r.one.roles({ from: r.users.roleId, to: r.roles.id }) },
        roles: { users: r.many.users() },
      }));

      const whereSql = criteria.whereToSql(
        users,
        { role: { name: { ilike: '%admin%' } } },
        {
          tableRelations: (relationsConfig as any).users.relations,
          tablesRelations: relationsConfig as any,
        },
      );

      expect(whereSql).toBeDefined();
    });

    it('returns undefined for an empty or missing filter', () => {
      expect(criteria.whereToSql(users, undefined)).toBeUndefined();
      expect(criteria.whereToSql(users, {})).toBeUndefined();
    });
  });

  describe('core select builder fallback — where application', () => {
    it('applies the supplied where SQL to the builder chain', () => {
      const dsl: QueryStatement = {
        where: { name: { eq: 'x' } },
        order: [{ field: 'role.name', dir: 'asc' }],
      };
      const translation = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;
      const whereSql = criteria.whereToSql(users, translation.where);

      const { builder, calls } = createMockCoreBuilder();
      criteria.buildCoreFallbackSelect(
        builder,
        users,
        { role: { table: roles, sourceColumn: users.roleId, targetColumn: roles.id } },
        translation,
        whereSql,
      );

      expect(calls.where).toHaveLength(1);
      expect(calls.where[0][0]).toBe(whereSql);
    });

    it('does not call where on the builder when no where SQL is supplied', () => {
      const dsl: QueryStatement = { order: [{ field: 'role.name', dir: 'asc' }] };
      const translation = criteria.translate(dsl) as DrizzleCoreFallbackTranslation;

      const { builder, calls } = createMockCoreBuilder();
      criteria.buildCoreFallbackSelect(
        builder,
        users,
        { role: { table: roles, sourceColumn: users.roleId, targetColumn: roles.id } },
        translation,
      );

      expect(calls.where).toHaveLength(0);
    });
  });
});

// ────────────────────────────────────────────────────────────────────
// Limitation (f) closed by retarget-cli-codegen-to-drizzle §11.1/11.2:
// `implements()` threads `cQMetadata.timezone` through the DSL date-filter
// handling — same observable behavior as the Sequelize incumbent
// (`setSequelizeFunctions`): a scalar filter value matching the
// `YYYY-MM-DD HH:mm:ss` timestamp shape is re-interpreted from the request
// timezone into the datasource timezone (process.env.TZ) BEFORE the where
// is compiled. Non-timestamp values and metadata without a timezone pass
// through untouched.
// ────────────────────────────────────────────────────────────────────
describe('DrizzleCriteria — cQMetadata.timezone threading (limitation f)', () => {
  const criteria = new DrizzleCriteria();
  const originalTz = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = 'UTC';
  });

  afterAll(() => {
    process.env.TZ = originalTz;
  });

  it('normalizes a scalar timestamp filter value from the request timezone to the datasource timezone', () => {
    const out = criteria.implements(
      { where: { createdAt: { gte: '2024-06-15 14:30:00' } } },
      { timezone: 'America/New_York' },
    );
    const where = out.where as { createdAt: { gte: string } };

    // 14:30 in New York (EDT, UTC-4) = 18:30 UTC
    expect(where.createdAt.gte).toBe('2024-06-15 18:30:00');
  });

  it('normalizes BOTH bounds of a between filter (decomposed to gte/lte)', () => {
    const out = criteria.implements(
      { where: { createdAt: { between: ['2024-06-15 00:00:00', '2024-06-15 23:59:59'] } } },
      { timezone: 'America/New_York' },
    );
    const where = out.where as { createdAt: { gte: string; lte: string } };

    expect(where.createdAt.gte).toBe('2024-06-15 04:00:00');
    expect(where.createdAt.lte).toBe('2024-06-16 03:59:59');
  });

  it('normalizes timestamp elements inside an `in` array filter', () => {
    const out = criteria.implements(
      { where: { createdAt: { in: ['2024-06-15 14:30:00', '2024-06-16 14:30:00'] } } },
      { timezone: 'America/New_York' },
    );
    const where = out.where as { createdAt: { in: string[] } };

    expect(where.createdAt.in).toEqual(['2024-06-15 18:30:00', '2024-06-16 18:30:00']);
  });

  it('normalizes timestamp values inside a relation node where', () => {
    const statement: QueryStatement = {
      relations: {
        role: { where: { updatedAt: { lt: '2024-06-15 14:30:00' } } },
      },
    };
    const out = criteria.implements(statement, { timezone: 'America/New_York' });
    const withClause = out.with as { role: { where: { updatedAt: { lt: string } } } };

    expect(withClause.role.where.updatedAt.lt).toBe('2024-06-15 18:30:00');
  });

  it('leaves values untouched when cQMetadata has no timezone', () => {
    const out = criteria.implements({ where: { createdAt: { gte: '2024-06-15 14:30:00' } } }, {});
    const where = out.where as { createdAt: { gte: string } };

    expect(where.createdAt.gte).toBe('2024-06-15 14:30:00');
  });

  it('leaves values untouched when no cQMetadata is passed at all', () => {
    const out = criteria.implements({
      where: { createdAt: { gte: '2024-06-15 14:30:00' } },
    });
    const where = out.where as { createdAt: { gte: string } };

    expect(where.createdAt.gte).toBe('2024-06-15 14:30:00');
  });

  it('leaves non-timestamp strings untouched even with a timezone present', () => {
    const out = criteria.implements(
      { where: { name: { eq: 'not-a-timestamp' }, createdAt: { isNull: false } } },
      { timezone: 'America/New_York' },
    );
    const where = out.where as { name: { eq: string } };

    expect(where.name.eq).toBe('not-a-timestamp');
  });
});
