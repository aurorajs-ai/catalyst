/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
} from '@api/graphql';
import {
  BusinessPartnerPortalFindSupplierDocumentByIdService,
  BusinessPartnerPortalUpdateSupplierDocumentByIdService,
} from '@app/business-partner-portal/supplier-document';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateSupplierDocumentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.supplierDocument.updated')
  @ApplySchema(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    const supplierDocument = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, not found`,
      );
    }

    const dataToUpdate = Obj.diff(payload, supplierDocument);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
