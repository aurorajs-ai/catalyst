import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';

/**
 * Returns the constraint with `status ne LINKED` ANDed into its `where`: a LINKED document belongs
 * to the purchase invoice, so the back-office reads never return it. The exclusion goes into the
 * constraint, not the client query, so a client filter can only narrow it. The input is not
 * mutated.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 */
export function businessPartnerPortalExcludeLinkedSupplierDocuments(
  constraint?: QueryStatement,
): QueryStatement {
  const notLinked = {
    status: { ne: BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED },
  };

  return {
    ...constraint,
    where: constraint?.where ? { and: [constraint.where, notLinked] } : notLinked,
  };
}
