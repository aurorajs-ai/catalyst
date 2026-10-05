import { QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

const FORBIDDEN_KEYS = ['relations', 'include'] as const;

// Tenant reads are exposed to supplier accounts and `@TenantConstraint` scopes only the root
// `where`: nested relations are not tenant-scoped, so they are rejected, never stripped.
export function businessPartnerPortalAssertNoTenantReadRelations(
  ...statements: (QueryStatement | undefined)[]
): void {
  const hasRelations = statements.some(
    (statement) => statement && FORBIDDEN_KEYS.some((key) => key in statement),
  );

  if (hasRelations) {
    throw new BadRequestException({
      statusCode: 400,
      message: 'Tenant reads do not accept relations in the query or the constraint',
      translation: 'businessPartnerPortal.error.tenantReadRelationsNotAllowed',
    });
  }
}
