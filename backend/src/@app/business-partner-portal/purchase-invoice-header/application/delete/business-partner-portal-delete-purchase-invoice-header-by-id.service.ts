/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
// #region AI customizations
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository } from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
// Leaf imports for supplier-document, not its barrel: this service is reached by the rules-engine
// registration, and that barrel closes a require cycle that leaves this class undefined at DI time.
import {
  BusinessPartnerPortalDeleteSupplierDocumentByIdService,
  type BusinessPartnerPortalDeletedSupplierDocumentFile,
} from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
// #endregion
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
    // #region AI customizations
    private readonly positionRepository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
    private readonly positionTaxRepository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
    private readonly taxBreakdownRepository: BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
    private readonly traceRepository: BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository,
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    private readonly deleteSupplierDocumentService: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
    // #endregion
  ) {}

  // #region AI customizations
  /**
   * Deletes the invoice and, with the same repository options (so inside the caller's
   * transaction), its linked supplier document ROW, which the invoice owns (BR-BPP-SUPPLIER-DOCUMENT-017),
   * and every dependent row the child tables hold without a foreign key: lines, the taxes of those
   * lines, the tax breakdown and the traces. The document row takes the content of its agent runs
   * with it.
   * Returns the document's stored file for the caller to remove AFTER its transaction commits;
   * this service never touches storage.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-021
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-090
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

    // Dependents have no FK (avoidConstraint), so nothing cascades: each delete is scoped by this
    // invoice's id, and the line taxes (which hang from the lines) by the ids of its lines.
    const byInvoice = { where: { purchaseInvoiceHeaderId: { eq: purchaseInvoiceHeader.id } } };
    const positions = await this.positionRepository.get({ queryStatement: byInvoice, handlerMeta });
    const deleteOptions = handlerMeta?.repositoryOptions;

    if (positions.length > 0) {
      await this.positionTaxRepository.delete({
        queryStatement: {
          where: { purchaseInvoicePositionId: { in: positions.map((position) => position.id) } },
        },
        deleteOptions,
        handlerMeta,
      });
    }
    await this.positionRepository.delete({ queryStatement: byInvoice, deleteOptions, handlerMeta });
    await this.taxBreakdownRepository.delete({
      queryStatement: byInvoice,
      deleteOptions,
      handlerMeta,
    });
    await this.traceRepository.delete({
      queryStatement: byInvoice,
      deleteOptions,
      handlerMeta,
    });
    // #endregion

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!purchaseInvoiceHeader)
      throw new NotFoundException('BusinessPartnerPortalPurchaseInvoiceHeader not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });

    // #region AI customizations
    return deletedFile;
    // #endregion
  }
}
