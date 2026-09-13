import { DEFAULT_MAX_DEPTH, LOGICAL_OPERATOR, QueryStatement } from '@aurorajs.dev/core-back';
import { ForbiddenException } from '@nestjs/common';

const ACCOUNTS_RELATION = 'accounts';
const AGGREGATE_NAME = 'HubApp';

type ClauseNode = Record<string, unknown>;

function isClauseNode(value: unknown): value is ClauseNode {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAccountsPath(field: unknown): field is string {
  return (
    typeof field === 'string' &&
    (field === ACCOUNTS_RELATION || field.startsWith(`${ACCOUNTS_RELATION}.`))
  );
}

function rejectPath(path: string): never {
  throw new ForbiddenException({
    statusCode: 403,
    error: 'Forbidden',
    message: `Query on relation path "${path}" of ${AGGREGATE_NAME} is not allowed.`,
    translation: 'Errors.HubAppAccountsNotQueryable',
    params: { path, aggregate: AGGREGATE_NAME },
  });
}

/**
 * Extends `path` along the first entry of a where subtree so the rejection names a column, not
 * just the relation: an object value is a segment, a logical operator is transparent, and any
 * other value ends the path. The test is the SHAPE of the value, not membership in
 * `WHERE_OPERATOR`, so an operand that is itself an object leaks its operator key into the
 * reported path (`accounts.email.eq`). That operand is invalid input `QueryDslValidator` rejects,
 * and the 403 fires either way, so the accuracy is not worth a second vocabulary here.
 */
function describeReferencedPath(path: string, node: unknown, depth: number): string {
  if (depth > DEFAULT_MAX_DEPTH || !isClauseNode(node)) return path;

  const firstEntry = Object.entries(node)[0];
  if (!firstEntry) return path;

  const [key, child] = firstEntry;
  if (key === LOGICAL_OPERATOR.AND || key === LOGICAL_OPERATOR.OR || key === LOGICAL_OPERATOR.NOT) {
    const firstClause = Array.isArray(child) ? child[0] : child;
    return describeReferencedPath(path, firstClause, depth + 1);
  }
  if (!isClauseNode(child)) return path;

  return describeReferencedPath(`${path}.${key}`, child, depth + 1);
}

/**
 * Walks only the HubApp level of a where clause (root keys and the clauses under logical
 * operators): a key named `accounts` under another relation belongs to that relation's target.
 * Depth counts exactly like `QueryDslValidator` (root at 1), which rejects anything deeper before
 * SQL is built, so stopping at `DEFAULT_MAX_DEPTH` still walks every clause that can execute.
 */
function assertWhereClause(clause: unknown, depth: number): void {
  if (depth > DEFAULT_MAX_DEPTH || !isClauseNode(clause)) return;

  for (const [key, child] of Object.entries(clause)) {
    if (
      key === LOGICAL_OPERATOR.AND ||
      key === LOGICAL_OPERATOR.OR ||
      key === LOGICAL_OPERATOR.NOT
    ) {
      const nestedClauses = Array.isArray(child) ? child : [child];
      for (const nestedClause of nestedClauses) assertWhereClause(nestedClause, depth + 1);
      continue;
    }
    if (isAccountsPath(key)) rejectPath(describeReferencedPath(key, child, depth + 1));
  }
}

/**
 * Rejects (403) any client reference to the `accounts` relation of HubApp from `where`, `order`
 * or `aggregation`. A `where` on `accounts` compiles to an EXISTS through the HubAppAccount pivot,
 * so the presence of rows is an oracle over IamAccount / IamUser columns for every caller of the
 * launchpad read. Never mutates the statement; `relations`/`include` are left to
 * `hubSanitizeEagerLoads`, since a where inside a relations node filters children, not HubApp rows.
 *
 * @throws ForbiddenException naming the referenced path
 */
export function hubAssertNoAccountsReference(statement: QueryStatement | undefined): void {
  if (!statement) return;

  assertWhereClause(statement.where, 1);

  const orderClauses = Array.isArray(statement.order) ? statement.order : [];
  for (const orderClause of orderClauses) {
    if (isAccountsPath(orderClause?.field)) rejectPath(orderClause.field);
  }

  const aggregation = statement.aggregation;
  const aggregateFields = Array.isArray(aggregation?.fields) ? aggregation.fields : [];
  for (const aggregateField of aggregateFields) {
    if (isAccountsPath(aggregateField?.field)) rejectPath(aggregateField.field);
  }

  const groupByFields = Array.isArray(aggregation?.groupBy) ? aggregation.groupBy : [];
  for (const groupByField of groupByFields) {
    if (isAccountsPath(groupByField)) rejectPath(groupByField);
  }
}
