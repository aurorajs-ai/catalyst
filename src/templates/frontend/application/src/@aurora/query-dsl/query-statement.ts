import type { AggregateFunction, OrderDirection } from './operator';

/**
 * Frontend-local types of the Aurora Query DSL statement — the shape every
 * query builder in `@aurora` emits and the F3 backend receives as
 * `QueryStatementInput` (whose SDL fields are JSON scalars, so THIS is
 * the structural contract; anchor call sites with `satisfies
 * QueryStatement`).
 *
 * Mirrors the server-side source of truth
 * (`aurora-core-back/src/domain/persistence/query-dsl/query-statement.ts`).
 * See `operator.ts` for why the types live locally in `@aurora`
 * (design D1, HR-PORTS-001).
 */

/** A JSON-safe scalar — the only value shape accepted by comparison operators. */
export type ScalarValue = string | number | boolean | null;

/**
 * A leaf comparison against a single field, e.g. `{ eq: 'admin' }` or
 * `{ between: [1, 10] }`. Exactly the operators in `WHERE_OPERATOR`
 * are accepted — enforced server-side by the default-deny whitelist validator.
 */
export interface WhereLeaf {
  iLike?: string;
  eq?: ScalarValue;
  ne?: ScalarValue;
  gt?: ScalarValue;
  gte?: ScalarValue;
  lt?: ScalarValue;
  lte?: ScalarValue;
  in?: ScalarValue[];
  notIn?: ScalarValue[];
  between?: [ScalarValue, ScalarValue];
  isNull?: boolean;
  contains?: ScalarValue | ScalarValue[];
  overlap?: ScalarValue | ScalarValue[];
}

/** Logical connectors combining nested `where` nodes. */
export interface LogicalWhere {
  and?: WhereClause[];
  or?: WhereClause[];
  not?: WhereClause;
}

/**
 * A field or relation key mapped either to a leaf comparison or to a nested
 * `where` node. A relation key here filters the PARENT rows via an EXISTS
 * check — it does NOT shape the loaded children (see `RelationNode`
 * for that).
 *
 * Declared as an interface (not a `Record<...>` type alias) because it is
 * mutually recursive with `WhereClause` — TypeScript rejects a generic
 * type alias that circularly references itself through another alias.
 */
export interface FieldWhere {
  [field: string]: WhereLeaf | WhereClause;
}

/** The recursive `where` tree: either a logical connector or field/relation keys. */
export type WhereClause = LogicalWhere | FieldWhere;

/** A single `order` entry. `field` accepts a dot-path to a relation column. */
export interface OrderClause {
  field: string;
  dir: OrderDirection;
}

/**
 * Recursive per-relation load shape. `true` loads the relation with no extra
 * shaping; the object form restricts/orders/paginates the loaded children
 * WITHOUT filtering the parent rows.
 */
export interface RelationNode {
  where?: WhereClause;
  order?: OrderClause[];
  limit?: number;
  offset?: number;
  relations?: RelationsBlock;
}

export type RelationsBlock = Record<string, true | RelationNode>;

/** A single aggregated field, e.g. `{ fn: 'avg', field: 'salary', as: 'avgSalary' }`. */
export interface AggregateField {
  fn: AggregateFunction;
  field: string;
  as?: string;
}

/** The aggregation block of the statement. */
export interface AggregationBlock {
  fields: AggregateField[];
  groupBy?: string[];
}

/**
 * The Aurora Query DSL statement — the ORM-neutral wire contract that
 * replaces the Sequelize-shaped `QueryStatement`. Carries no ORM-specific
 * keys (no `include`/`attributes`/`literal`/`col`/`fn`).
 */
export interface QueryStatement {
  where?: WhereClause;
  relations?: RelationsBlock;
  order?: OrderClause[];
  aggregation?: AggregationBlock;
  limit?: number;
  offset?: number;
}
