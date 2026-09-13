/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return supplierDocument;
  }
}
