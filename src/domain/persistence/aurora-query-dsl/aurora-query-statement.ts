import { AuroraAggregateFunction, AuroraOrderDirection } from './aurora-operator';

/** A JSON-safe scalar — the only value shape accepted by comparison operators. */
export type AuroraScalar = string | number | boolean | null;

/**
 * A leaf comparison against a single field, e.g. `{ eq: 'admin' }` or
 * `{ between: [1, 10] }`. Exactly the operators in {@link AURORA_WHERE_OPERATOR}
 * are accepted — enforced at runtime by `AuroraQueryDslValidator`, not by this
 * type alone (the wire payload arrives as untyped JSON).
 */
export interface AuroraWhereLeaf {
  iLike?: string;
  eq?: AuroraScalar;
  ne?: AuroraScalar;
  gt?: AuroraScalar;
  gte?: AuroraScalar;
  lt?: AuroraScalar;
  lte?: AuroraScalar;
  in?: AuroraScalar[];
  notIn?: AuroraScalar[];
  between?: [AuroraScalar, AuroraScalar];
  isNull?: boolean;
  contains?: AuroraScalar | AuroraScalar[];
  overlap?: AuroraScalar | AuroraScalar[];
}

/** Logical connectors combining nested `where` nodes. */
export interface AuroraLogicalWhere {
  and?: AuroraWhereClause[];
  or?: AuroraWhereClause[];
  not?: AuroraWhereClause;
}

/**
 * A field or relation key mapped either to a leaf comparison or to a nested
 * `where` node. A relation key here filters the PARENT rows via an EXISTS
 * check — it does NOT shape the loaded children (see {@link AuroraRelationNode}
 * for that).
 *
 * Declared as an interface (not a `Record<...>` type alias) because it is
 * mutually recursive with {@link AuroraWhereClause} — TypeScript rejects a
 * generic type alias that circularly references itself through another alias.
 */
export interface AuroraFieldWhere {
  [field: string]: AuroraWhereLeaf | AuroraWhereClause;
}

/** The recursive `where` tree: either a logical connector or field/relation keys. */
export type AuroraWhereClause = AuroraLogicalWhere | AuroraFieldWhere;

/** A single `order` entry. `field` accepts a dot-path to a relation column. */
export interface AuroraOrderClause {
  field: string;
  dir: AuroraOrderDirection;
}

/**
 * Recursive per-relation load shape. `true` loads the relation with no extra
 * shaping; the object form restricts/orders/paginates the loaded children
 * WITHOUT filtering the parent rows.
 */
export interface AuroraRelationNode {
  where?: AuroraWhereClause;
  order?: AuroraOrderClause[];
  limit?: number;
  offset?: number;
  relations?: AuroraRelationsBlock;
}

export type AuroraRelationsBlock = Record<string, true | AuroraRelationNode>;

/** A single aggregated field, e.g. `{ fn: 'avg', field: 'salary', as: 'avgSalary' }`. */
export interface AuroraAggregateField {
  fn: AuroraAggregateFunction;
  field: string;
  as?: string;
}

/** The aggregation block — routed to Drizzle's core select builder. */
export interface AuroraAggregationBlock {
  fields: AuroraAggregateField[];
  groupBy?: string[];
}

/**
 * The Aurora Query DSL — the ORM-neutral wire contract that replaces the
 * Sequelize-shaped `QueryStatement`. Carries no ORM-specific keys (no
 * `include`/`attributes`/`literal`/`col`/`fn`).
 */
export interface AuroraQueryStatement {
  where?: AuroraWhereClause;
  relations?: AuroraRelationsBlock;
  order?: AuroraOrderClause[];
  aggregation?: AuroraAggregationBlock;
  limit?: number;
  offset?: number;
}
