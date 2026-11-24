/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdService } from '@app/business-partner-portal/business-partner-legal-entity/application/delete/business-partner-portal-delete-business-partner-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService } from '@app/business-partner-portal/business-partner-legal-entity/application/find/business-partner-portal-find-business-partner-legal-entity-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartnerLegalEntity.deleted')
  @Format(BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema)
  async main(
    businessPartnerId: string,
    legalEntityId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    const businessPartnerLegalEntity = await this.findByIdService.main(
      businessPartnerId,
      legalEntityId,
      constraint,
      handlerMeta,
    );

    if (!businessPartnerLegalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalBusinessPartnerLegalEntity with businessPartnerId: ${businessPartnerId}, legalEntityId: ${legalEntityId}, not found`,
      );
    }

    await this.deleteByIdService.main(businessPartnerId, legalEntityId, constraint, handlerMeta);

    return businessPartnerLegalEntity;
  }
}
