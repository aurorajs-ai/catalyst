import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { LOGICAL_OPERATOR, WHERE_OPERATOR } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

const ALLOWED_STATEMENT_KEYS = new Set(['where', 'order', 'limit', 'offset']);
const WHERE_OPERATORS = new Set<string>(Object.values(WHERE_OPERATOR));
// `notes` is internal per the YAML declaration ("Not visible to supplier"): never filterable or sortable.
const OWN_COLUMNS = new Set(
  BusinessPartnerPortalSupplierDocumentFieldSchema.filter(
    (field) => field.type !== 'relation' && field.name !== 'notes',
  ).map((field) => field.name),
);

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function isAllowedWhere(where: unknown): boolean {
  if (!isPlainObject(where)) return false;

  return Object.entries(where).every(([key, value]) => {
    if (key === LOGICAL_OPERATOR.AND || key === LOGICAL_OPERATOR.OR) {
      return Array.isArray(value) && value.every(isAllowedWhere);
    }
    if (key === LOGICAL_OPERATOR.NOT) return isAllowedWhere(value);
    if (!OWN_COLUMNS.has(key) || !isPlainObject(value)) return false;

    const operators = Object.keys(value);

    return operators.length > 0 && operators.every((operator) => WHERE_OPERATORS.has(operator));
  });
}

function isAllowedOrder(order: unknown): boolean {
  return (
    Array.isArray(order) &&
    order.every((clause) => isPlainObject(clause) && OWN_COLUMNS.has(clause.field as string))
  );
}

function isAllowedStatement(statement: unknown): boolean {
  if (!isPlainObject(statement)) return false;

  return Object.entries(statement).every(([key, value]) => {
    if (!ALLOWED_STATEMENT_KEYS.has(key)) return false;
    if (key === 'where') return isAllowedWhere(value);
    if (key === 'order') return isAllowedOrder(value);

    return true;
  });
}

// Tenant reads are exposed to supplier accounts and `@TenantConstraint` scopes only the root rows:
// a relation key inside `where` compiles to an untenanted EXISTS, so only own-column filters and
// sorts are accepted. Anything else is rejected, never stripped.
export function businessPartnerPortalAssertTenantReadStatement(...statements: unknown[]): void {
  const isAllowed = statements.every(
    (statement) => statement == null || isAllowedStatement(statement),
  );

  if (!isAllowed) {
    throw new BadRequestException({
      statusCode: 400,
      message:
        'Tenant reads only accept filters and sorts on the document own columns, in the query and the constraint',
      translation: 'businessPartnerPortal.error.tenantReadStatementNotAllowed',
    });
  }
}
