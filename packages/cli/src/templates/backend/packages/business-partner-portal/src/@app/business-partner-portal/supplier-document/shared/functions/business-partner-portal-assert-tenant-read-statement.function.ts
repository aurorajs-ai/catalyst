import { LOGICAL_OPERATOR } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

// `notes` is internal per the YAML declaration ("Not visible to supplier").
const INTERNAL_COLUMN = 'notes';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function whereUsesNotes(where: unknown): boolean {
  if (!isPlainObject(where)) return false;

  return Object.entries(where).some(([key, value]) => {
    if (key === LOGICAL_OPERATOR.AND || key === LOGICAL_OPERATOR.OR) {
      return Array.isArray(value) && value.some(whereUsesNotes);
    }
    if (key === LOGICAL_OPERATOR.NOT) return whereUsesNotes(value);

    return key === INTERNAL_COLUMN;
  });
}

function orderUsesNotes(order: unknown): boolean {
  return (
    Array.isArray(order) &&
    order.some((clause) => isPlainObject(clause) && clause.field === INTERNAL_COLUMN)
  );
}

function aggregationUsesNotes(aggregation: unknown): boolean {
  if (!isPlainObject(aggregation)) return false;

  const { fields, groupBy } = aggregation;

  return (
    (Array.isArray(fields) &&
      fields.some((entry) => isPlainObject(entry) && entry.field === INTERNAL_COLUMN)) ||
    (Array.isArray(groupBy) && groupBy.includes(INTERNAL_COLUMN))
  );
}

function statementUsesNotes(statement: unknown): boolean {
  if (!isPlainObject(statement)) return false;

  return (
    whereUsesNotes(statement.where) ||
    orderUsesNotes(statement.order) ||
    aggregationUsesNotes(statement.aggregation)
  );
}

/**
 * Tenant reads are exposed to supplier accounts. `@TenantConstraint` (core-back) already rejects
 * every relation and malformed shape before the handler runs, so the only BC rule left is the
 * internal `notes` column: it can be neither filtered, sorted nor aggregated. Rejected, never
 * stripped.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-021
 */
export function businessPartnerPortalAssertTenantReadStatement(...statements: unknown[]): void {
  if (statements.some(statementUsesNotes)) {
    throw new BadRequestException({
      statusCode: 400,
      message: 'The internal notes column cannot be filtered, sorted or aggregated in tenant reads',
      translation: 'businessPartnerPortal.error.tenantReadStatementNotAllowed',
    });
  }
}
