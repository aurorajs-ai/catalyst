/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

// #region customizations
/**
 * A LINKED document belongs to the purchase invoice and is not deleted from here.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 */
// #endregion
@Injectable()
export class BusinessPartnerPortalDeleteSupplierDocumentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.supplierDocument.deleted')
  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    const supplierDocument = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(
        `BusinessPartnerPortalSupplierDocument with id: ${id}, not found`,
      );
    }

    // #region customizations
    if (supplierDocument.status === BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED) {
      throw new BadRequestException(
        `BusinessPartnerPortalSupplierDocument with id: ${id}, cannot be deleted from status: ${supplierDocument.status}`,
      );
    }
    // #endregion

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return supplierDocument;
  }
}
