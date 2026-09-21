/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindLegalEntityService) {}

  @Format(BusinessPartnerPortalLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    const legalEntity = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(`BusinessPartnerPortalLegalEntity not found`);
    }

    return legalEntity;
  }
}
