import { defineRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { integer, numeric, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import { QueryDslError, QueryStatement } from '../../../domain/persistence/query-dsl/index.js';
import {
  DrizzleCoreFallbackTranslation,
  DrizzleCriteria,
  DrizzleRelationsContext,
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

// ────────────────────────────────────────────────────────────────────
// design D5 fixture — the companion shape the scoped to-many order compiles
// against: a parent (`country`), its to-many companion (`countryI18n`), and a
// second parent (`administrativeAreaLevel1`) reaching the SAME companion
// through a to-one hop (`country`). A live (unconnected) `drizzle()` handle
// harvests the REAL processed `TablesRelationalConfig` — mirrors
// `drizzle-base.repository.spec.ts`'s pattern: a `Pool` pointed at a dead
// port never connects, construction is lazy, no live Postgres involved.
// ────────────────────────────────────────────────────────────────────
const country = pgTable('common_country', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  rowId: integer('row_id'),
});
const countryI18n = pgTable('common_country_i18n', {
  id: uuid('id').primaryKey(),
  countryId: uuid('country_id'),
  langId: uuid('lang_id'),
  name: text('name'),
});
const administrativeAreaLevel1 = pgTable('common_administrative_area_level_1', {
  id: uuid('id').primaryKey(),
  countryId: uuid('country_id'),
  rowId: integer('row_id'),
});

const i18nRelationsDef = defineRelations(
  { country, countryI18n, administrativeAreaLevel1 },
  (r) => ({
    country: { countryI18n: r.many.countryI18n() },
    countryI18n: { country: r.one.country({ from: r.countryI18n.countryId, to: r.country.id }) },
    administrativeAreaLevel1: {
      country: r.one.country({ from: r.administrativeAreaLevel1.countryId, to: r.country.id }),
    },
  }),
);

const i18nHarvestDb = drizzle({
  client: new Pool({ host: 'localhost', port: 1 }),
  schema: { country, countryI18n, administrativeAreaLevel1 },
  relations: i18nRelationsDef,
} as never);

/** Narrow structural view of the harvested handle's `.query.<table>.findMany(...).toSQL()` seam. */
interface I18nHarvestDbQuery {
  query: Record<
    string,
    {
      findMany: (config: Record<string, unknown>) => {
        toSQL: () => { sql: string; params: unknown[] };
      };
    }
  >;
}
const i18nQuery = (i18nHarvestDb as unknown as I18nHarvestDbQuery).query;

const i18nProcessedRelations = (
  i18nHarvestDb as unknown as { _: { relations: Record<string, { relations: unknown }> } }
)._.relations;

function relationsContextFor(queryKey: string): DrizzleRelationsContext {
  return {
    tableRelations: i18nProcessedRelations[queryKey].relations as Record<string, unknown>,
    tablesRelations: i18nProcessedRelations as unknown as Record<string, unknown>,
  };
}

const EN_LANG_ID = '7c4754e7-3363-48ca-af99-632522226b51';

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

      const merged = criteria.mergeQueryConstraintStatement(query, constraint) as QueryStatement;

      expect(merged.where).toEqual({
        and: [{ name: { eq: 'x' } }, { tenantId: { eq: 't1' } }],
      });
      expect(merged.limit).toBe(10);
    });

    it('keeps the single where clause when only one side provides it', () => {
      const query: QueryStatement = { where: { name: { eq: 'x' } } };
      const constraint: QueryStatement = {};

      const merged = criteria.mergeQueryConstraintStatement(query, constraint) as QueryStatement;

      expect(merged.where).toEqual({ name: { eq: 'x' } });
    });

    it('deep-merges relations from both sides instead of the constraint replacing the query relations', () => {
      const query: QueryStatement = { relations: { role: true } };
      const constraint: QueryStatement = { relations: { tags: true } };

      const merged = criteria.mergeQueryConstraintStatement(query, constraint) as QueryStatement;

      // A shallow `{ ...query, ...constraint }` spread would drop `role`
      // entirely (constraint.relations wholesale-replaces query.relations).
      expect(merged.relations).toEqual({ role: true, tags: true });
    });

    it('does not AND-wrap when one side has an explicit empty where object', () => {
      const query: QueryStatement = { where: {} };
      const constraint: QueryStatement = { where: { name: { eq: 'x' } } };

      const merged = criteria.mergeQueryConstraintStatement(query, constraint) as QueryStatement;

      // `{}` is truthy in JS — a naive `query.where && constraint.where` gate
      // would still AND-wrap, emitting the nonsensical `{ and: [{}, x] }`.
      expect(merged.where).toEqual({ name: { eq: 'x' } });
    });

    it('turns a client relation "true" into the object node the constraint adds', () => {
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

      const merged = criteria.mergeQueryConstraintStatement(query, constraint) as QueryStatement;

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

  describe('aggregation + relations is rejected on the merged statement', () => {
    it('rejects aggregation in the query with relations arriving from the constraint', () => {
      const query: QueryStatement = {
        aggregation: { fields: [{ fn: 'max', field: 'notes', as: 'id' }] },
      };
      const constraint: QueryStatement = { relations: { account: true } };

      const merged = criteria.mergeQueryConstraintStatement(query, constraint);

      expect(() => criteria.implements(merged)).toThrow(QueryDslError);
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

  // Design D5 — classification. Every case must fail if the classification
  // logic breaks: no mock of `translate()` itself.
  describe('scoped to-many order — classification (design D5)', () => {
    it('a to-one dot-path over a REAL relation only stays on the core engine, unchanged from today', () => {
      // `administrativeAreaLevel1.country` is a genuine to-one relation in the fixture registry —
      // exercises `classifyOrderClause`'s RESOLVED `to-one` branch (`hops.length === 1`), not the
      // unknown-relation branch (see the dedicated case right below for that one).
      const dsl: QueryStatement = { order: [{ field: 'country.name', dir: 'asc' }] };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('administrativeAreaLevel1'),
      );
      expect(translated.engine).toBe('core');
    });

    it('a dot-path naming an UNKNOWN relation, alone (no to-many clause in the list), also stays on the core engine', () => {
      // `country` has no `role` relation in the fixture registry — exercises
      // `classifyOrderClause`'s unknown-relation branch (`kind: 'to-one'`, `hops: []`). Distinct
      // from the mixed-list case below: here the list has NO to-many clause at all, so the plan is
      // computed but discarded — routing never touches `assertScopedOrderPlansAreSafe`.
      const dsl: QueryStatement = { order: [{ field: 'role.name', dir: 'asc' }] };
      const translated = criteria.translate(dsl, undefined, relationsContextFor('country'));
      expect(translated.engine).toBe('core');
    });

    it('a scoped to-many dot-path routes to rqb with an orderBy function', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [{ field: 'countryI18n.name', dir: 'asc' }],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('country'),
      ) as DrizzleRqbTranslation;
      expect(translated.engine).toBe('rqb');
      expect(typeof translated.orderBy).toBe('function');
    });

    it('a mixed list [countryI18n.name, rowId] compiles as ONE callback', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('country'),
      ) as DrizzleRqbTranslation;
      expect(translated.engine).toBe('rqb');
      expect(typeof translated.orderBy).toBe('function');
    });

    it('a nested through-relation path (country.countryI18n.name) routes to rqb', () => {
      const dsl: QueryStatement = {
        relations: {
          country: { relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } } },
        },
        order: [{ field: 'country.countryI18n.name', dir: 'asc' }],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('administrativeAreaLevel1'),
      ) as DrizzleRqbTranslation;
      expect(translated.engine).toBe('rqb');
      expect(typeof translated.orderBy).toBe('function');
    });

    it('rejects an order-by to-many relation whose node is absent from relations', () => {
      const dsl: QueryStatement = { order: [{ field: 'countryI18n.name', dir: 'asc' }] };
      expect(() => criteria.translate(dsl, undefined, relationsContextFor('country'))).toThrow(
        /countryI18n\.name/,
      );
    });

    it('rejects an order-by to-many relation whose node is `true` (no scoping where)', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: true },
        order: [{ field: 'countryI18n.name', dir: 'asc' }],
      };
      expect(() => criteria.translate(dsl, undefined, relationsContextFor('country'))).toThrow(
        /countryI18n\.name/,
      );
    });

    it('rejects an order-by to-many relation whose node has no `where`', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: {} },
        order: [{ field: 'countryI18n.name', dir: 'asc' }],
      };
      expect(() => criteria.translate(dsl, undefined, relationsContextFor('country'))).toThrow(
        /countryI18n\.name/,
      );
    });

    it('rejects a through-relation order-by sort with no scoping relation node at all', () => {
      const dsl: QueryStatement = { order: [{ field: 'country.countryI18n.name', dir: 'asc' }] };
      expect(() =>
        criteria.translate(dsl, undefined, relationsContextFor('administrativeAreaLevel1')),
      ).toThrow(/country\.countryI18n\.name/);
    });

    it('rejects two to-many hops in the same dot-path', () => {
      // administrativeAreaLevel1 has no such shape in the real fixture — build a synthetic
      // two-to-many registry inline to exercise the guard.
      const level2 = pgTable('common_administrative_area_level_2', {
        id: uuid('id').primaryKey(),
      });
      const relationsContext: DrizzleRelationsContext = {
        tableRelations: {
          countryI18n: { relationType: 'many', targetTableName: 'countryI18n' } as never,
        },
        tablesRelations: {
          countryI18n: {
            relations: { level2Many: { relationType: 'many', targetTableName: 'level2' } as never },
          },
          level2: { relations: {} },
        },
      };
      void level2;
      const dsl: QueryStatement = { order: [{ field: 'countryI18n.level2Many.name', dir: 'asc' }] };
      expect(() => criteria.translate(dsl, undefined, relationsContext)).toThrow(
        /countryI18n\.level2Many\.name/,
      );
    });

    it('rejects a to-one hop AFTER a to-many hop', () => {
      const relationsContext: DrizzleRelationsContext = {
        tableRelations: {
          countryI18n: { relationType: 'many', targetTableName: 'countryI18n' } as never,
        },
        tablesRelations: {
          countryI18n: {
            relations: { country: { relationType: 'one', targetTableName: 'country' } as never },
          },
          country: { relations: {} },
        },
      };
      const dsl: QueryStatement = { order: [{ field: 'countryI18n.country.name', dir: 'asc' }] };
      expect(() => criteria.translate(dsl, undefined, relationsContext)).toThrow(
        /countryI18n\.country\.name/,
      );
    });

    it("no relations context — today's behaviour (routes to core, no classification)", () => {
      const dsl: QueryStatement = { order: [{ field: 'countryI18n.name', dir: 'asc' }] };
      const translated = criteria.translate(dsl);
      expect(translated.engine).toBe('core');
    });

    // A MIXED list (a real scoped to-many clause alongside a dot-path naming an UNKNOWN relation)
    // must reject the unknown relation by name: `classifyOrderClause`'s unknown-relation branch
    // returns `{ kind: 'to-one', hops: [] }`, indistinguishable from a genuinely PLAIN column once
    // inside `buildScopedOrderByCallback` — `assertScopedOrderPlansAreSafe` closes that gap. A
    // to-one-only list (no to-many clause at all) still routes to the core-builder fallback, whose
    // OWN "Unknown relation" error already names the field (see the `order-by-relation dot-path`
    // repository spec).
    it('rejects an unknown relation in a dot-path when the list also contains a scoped to-many clause', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'bogusRel.id', dir: 'asc' },
        ],
      };
      expect(() => criteria.translate(dsl, undefined, relationsContextFor('country'))).toThrow(
        /bogusRel\.id/,
      );
    });

    // A to-one chain longer than one relation hop, sharing an `order` list with a genuine scoped
    // to-many clause, must be rejected by name instead of compiling into
    // `buildScopedOrderByCallback`'s unbounded hop loop (masked-property exposure via an unbounded
    // correlated join, e.g. a cycle in the relations registry). A single-hop to-one clause in the
    // SAME list must still compile — the cap is "more than one hop", not "any hop at all".
    it('rejects a to-one dot-path longer than one relation hop when the list also contains a scoped to-many clause', () => {
      // A two-hop cycle: `oneA` and `oneB` point at each other, so the dot-path can be made
      // arbitrarily long — the cap must reject it by LENGTH, not by detecting the cycle.
      const relationsContext: DrizzleRelationsContext = {
        tableRelations: {
          countryI18n: { relationType: 'many', targetTableName: 'countryI18n' } as never,
          oneA: { relationType: 'one', targetTableName: 'a' } as never,
        },
        tablesRelations: {
          countryI18n: { relations: {} },
          a: { relations: { oneB: { relationType: 'one', targetTableName: 'b' } as never } },
          b: { relations: { oneA: { relationType: 'one', targetTableName: 'a' } as never } },
        },
      };
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'oneA.oneB.oneA.oneB.secret', dir: 'asc' },
        ],
      };
      expect(() => criteria.translate(dsl, undefined, relationsContext)).toThrow(
        /oneA\.oneB\.oneA\.oneB\.secret/,
      );
    });

    it('keeps a single-hop to-one clause in a mixed list on the scoped path (the cap is "more than one hop")', () => {
      const dsl: QueryStatement = {
        relations: {
          country: { relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } } },
        },
        order: [
          { field: 'country.countryI18n.name', dir: 'asc' },
          { field: 'country.rowId', dir: 'asc' },
        ],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('administrativeAreaLevel1'),
      ) as DrizzleRqbTranslation;
      expect(translated.engine).toBe('rqb');
      expect(typeof translated.orderBy).toBe('function');
    });

    it('rejects a dot-path crossing a many-to-many ("through"/pivot) relation', () => {
      // `tags` carries its OWN scoping `where` (unlike the "no scoping where" cases above), so a
      // registry lacking the `throughTable` check would classify it as an ordinary `to-many` plan
      // and let `translate()` return successfully — the throw below proves the rejection is the
      // `throughTable` guard, not a coincidental "no scoping where" match on the same field name.
      const relationsContext: DrizzleRelationsContext = {
        tableRelations: {
          countryI18n: { relationType: 'many', targetTableName: 'countryI18n' } as never,
          tags: {
            relationType: 'many',
            targetTableName: 'tags',
            throughTable: {} as never,
          } as never,
        },
        tablesRelations: {
          countryI18n: { relations: {} },
          tags: { relations: {} },
        },
      };
      const dsl: QueryStatement = {
        relations: {
          countryI18n: { where: { langId: { eq: EN_LANG_ID } } },
          tags: { where: { id: { eq: 'x' } } },
        },
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'tags.name', dir: 'asc' },
        ],
      };
      expect(() => criteria.translate(dsl, undefined, relationsContext)).toThrow(/tags\.name/);
    });
  });

  // Design D5 — SQL-level proof: the real drizzle query builder over a lazy
  // `Pool` (pattern of `drizzle-base.repository.spec.ts:127-175`). No live
  // Postgres — `.toSQL()` compiles without connecting.
  describe('scoped to-many order — SQL compilation (design D5)', () => {
    it('own list: one correlated scalar subquery in order by, langId bound as a parameter, no extra join', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'rowId', dir: 'desc' },
        ],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('country'),
      ) as DrizzleRqbTranslation;

      const compiled = i18nQuery.country.findMany({ orderBy: translated.orderBy as never }).toSQL();

      expect(compiled.sql).toContain('order by');
      // One correlated scalar subquery, no extra JOIN on the root query itself.
      expect(compiled.sql).not.toMatch(/^select .* join /i);
      expect(compiled.sql).toMatch(/\(select .*from "common_country_i18n"/);
      // The language id travels as a bound parameter, never inlined into the SQL text.
      expect(compiled.sql).not.toContain(EN_LANG_ID);
      expect(compiled.params).toContain(EN_LANG_ID);
      // `row_id desc` after the subquery clause.
      expect(compiled.sql).toMatch(/\).*asc.*"row_id" desc/);
      // No duplicates by construction (the companion's unique (country_id, lang_id) index) — a
      // `limit 1` would turn a genuine multi-row bug into a silent arbitrary pick instead of
      // letting Postgres fail loudly (golden rule 2, design D-D).
      expect(compiled.sql).not.toMatch(/limit/i);
    });

    it('through relation: correlated subquery joins country then the companion, language id bound', () => {
      const dsl: QueryStatement = {
        relations: {
          country: { relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } } },
        },
        order: [{ field: 'country.countryI18n.name', dir: 'asc' }],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('administrativeAreaLevel1'),
      ) as DrizzleRqbTranslation;

      const compiled = i18nQuery.administrativeAreaLevel1
        .findMany({ orderBy: translated.orderBy as never })
        .toSQL();

      expect(compiled.sql).toContain('order by');
      expect(compiled.sql).not.toMatch(/^select .* join /i);
      expect(compiled.sql).toMatch(/"common_country".*"common_country_i18n"/);
      expect(compiled.sql).not.toContain(EN_LANG_ID);
      expect(compiled.params).toContain(EN_LANG_ID);
      // Same D-D guarantee through a relation: no `limit 1` safety net over a multi-row bug.
      expect(compiled.sql).not.toMatch(/limit/i);
    });
  });

  // An unknown column at the end of a scoped path, or an unknown plain root column in a mixed
  // list, must throw BEFORE any SQL reaches the database — naming the field — rather than compile
  // into a syntactically-broken (companion case, Postgres 42601) or column-less (root case, empty
  // identifier) `order by`.
  describe('scoped to-many order — unknown column is rejected before SQL is built (design D5)', () => {
    it('rejects an unknown column at the end of a scoped to-many path', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [{ field: 'countryI18n.bogusColumn', dir: 'asc' }],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('country'),
      ) as DrizzleRqbTranslation;

      expect(() =>
        i18nQuery.country.findMany({ orderBy: translated.orderBy as never }).toSQL(),
      ).toThrow(/bogusColumn/);
    });

    it('rejects an unknown plain root column in a mixed list', () => {
      const dsl: QueryStatement = {
        relations: { countryI18n: { where: { langId: { eq: EN_LANG_ID } } } },
        order: [
          { field: 'countryI18n.name', dir: 'asc' },
          { field: 'bogusColumn', dir: 'desc' },
        ],
      };
      const translated = criteria.translate(
        dsl,
        undefined,
        relationsContextFor('country'),
      ) as DrizzleRqbTranslation;

      expect(() =>
        i18nQuery.country.findMany({ orderBy: translated.orderBy as never }).toSQL(),
      ).toThrow(/bogusColumn/);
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
