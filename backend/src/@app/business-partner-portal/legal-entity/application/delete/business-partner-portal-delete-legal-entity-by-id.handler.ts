/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/delete/business-partner-portal-delete-legal-entity-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteLegalEntityByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntity.deleted')
  @Format(BusinessPartnerPortalLegalEntityFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    const legalEntity = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(`BusinessPartnerPortalLegalEntity with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return legalEntity;
  }
}
