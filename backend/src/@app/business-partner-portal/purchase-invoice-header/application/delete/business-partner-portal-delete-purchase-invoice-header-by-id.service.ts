/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
// #region AI customizations
// Leaf imports, not the supplier-document barrel: this service is reached by the rules-engine
// registration, and the barrel closes a require cycle that leaves this class undefined at DI time.
import {
  BusinessPartnerPortalDeleteSupplierDocumentByIdService,
  type BusinessPartnerPortalDeletedSupplierDocumentFile,
} from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
// #endregion
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
    // #region AI customizations
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    private readonly deleteSupplierDocumentService: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
    // #endregion
  ) {}

  // #region AI customizations
  /**
   * Deletes the invoice and, with the same repository options (so inside the caller's
   * transaction), its linked supplier document ROW, which the invoice owns (BR-BPP-SUPPLIER-DOCUMENT-017).
   * Returns the document's stored file for the caller to remove AFTER its transaction commits;
   * this service never touches storage.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-021
   */
  // #endregion
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalDeletedSupplierDocumentFile | undefined> {
    const purchaseInvoiceHeader = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // #region AI customizations
    // Global lookup, no client constraint: the linked document is found by its link, whatever the
    // caller's constraint hides.
    const linkedDocument = await this.findSupplierDocumentService.main(
      { where: { purchaseInvoiceHeaderId: { eq: purchaseInvoiceHeader.id } } },
      undefined,
      handlerMeta,
    );
    const deletedFile = linkedDocument
      ? await this.deleteSupplierDocumentService.deleteRow(
          linkedDocument.id,
          undefined,
          handlerMeta,
        )
      : undefined;
    // #endregion

    await this.repository.deleteById(purchaseInvoiceHeader.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });

    // #region AI customizations
    return deletedFile;
    // #endregion
  }
}
