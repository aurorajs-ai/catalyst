/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityByIdHandler {
  constructor(private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService) {}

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

    return legalEntity;
  }
}
