/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
// #region AI customizations
import {
  BusinessPartnerPortalDeleteSupplierDocumentByIdService,
  type BusinessPartnerPortalDeletedSupplierDocumentFile,
} from '@app/business-partner-portal/supplier-document/index.js';
// #endregion
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  Format,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    // #region AI customizations
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly deleteSupplierDocumentService: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
    // #endregion
  ) {}

  // #region AI customizations
  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-021
   * @rule BR-BPP-SUPPLIER-DOCUMENT-020
   */
  // #endregion
  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.deleted')
  @Format(BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const purchaseInvoiceHeader = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${id}, not found`,
      );
    }

    // #region AI customizations
    // One transaction for the invoice and its linked document row; the stored file goes only
    // after the commit, so a rollback never leaves a document without its file.
    const deletedFile = (await this.db.transaction(async (tx) =>
      this.deleteByIdService.main(id, constraint, {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      }),
    )) as BusinessPartnerPortalDeletedSupplierDocumentFile | undefined;

    if (deletedFile) await this.deleteSupplierDocumentService.deleteStoredFile(deletedFile);
    // #endregion

    return purchaseInvoiceHeader;
  }
}
