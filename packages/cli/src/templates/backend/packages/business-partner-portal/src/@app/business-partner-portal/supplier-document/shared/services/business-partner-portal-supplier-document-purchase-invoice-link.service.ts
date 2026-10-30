import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { HandlerMeta, WhereClause } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService {
  constructor(
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
  ) {}

  /**
   * Application-level guard for the 1:1 link between a supplier-document and a
   * purchase-invoice. The DB carries a NON-PARTIAL UNIQUE index on
   * `purchaseInvoiceHeaderId`; without this guard, pointing a document at an
   * already-linked invoice surfaces as a raw DB 500. This turns that into a
   * clean `ConflictException`.
   *
   * Semantics:
   *  - No-op when `purchaseInvoiceHeaderId` is null/absent (nothing to enforce —
   *    an unlinked document).
   *  - Only checks ACTIVE documents — the find service already excludes
   *    soft-deleted rows. Because the DB index is non-partial, a soft-deleted
   *    document still occupies the invoice at the DB level; re-linking an invoice
   *    freed only by a soft-delete is a rare edge case left to the index as the
   *    ultimate enforcer (out of scope for this guard).
   *  - On UPDATE, pass `excludeSupplierDocumentId` so the record being updated
   *    does not false-positive against itself.
   *
   * The uniqueness check is GLOBAL by design (the DB index is non-partial), so
   * this method deliberately does NOT accept a `constraint`: forwarding a
   * client-controlled `constraint.where` (it AND-merges with the guard's own
   * `where` in the repository) would let a crafted filter hide the conflicting
   * row and defeat the guard. `id: { ne }` already excludes the own record.
   */
  async assertPurchaseInvoiceHeaderNotAlreadyLinked(
    purchaseInvoiceHeaderId: string | null | undefined,
    excludeSupplierDocumentId?: string,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    if (!purchaseInvoiceHeaderId) return;

    const where: WhereClause = excludeSupplierDocumentId
      ? {
          and: [
            { purchaseInvoiceHeaderId: { eq: purchaseInvoiceHeaderId } },
            { id: { ne: excludeSupplierDocumentId } },
          ],
        }
      : { purchaseInvoiceHeaderId: { eq: purchaseInvoiceHeaderId } };

    const existing: BusinessPartnerPortalSupplierDocument | null =
      await this.findSupplierDocumentService.main({ where }, undefined, handlerMeta);

    if (existing) {
      throw new ConflictException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${purchaseInvoiceHeaderId} is already linked to another supplier document`,
      );
    }
  }
}
