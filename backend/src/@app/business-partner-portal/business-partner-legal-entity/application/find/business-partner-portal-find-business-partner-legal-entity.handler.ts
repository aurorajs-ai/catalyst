/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityService } from '@app/business-partner-portal/business-partner-legal-entity/application/find/business-partner-portal-find-business-partner-legal-entity.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindBusinessPartnerLegalEntityService,
  ) {}

  @Format(BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    const businessPartnerLegalEntity = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!businessPartnerLegalEntity) {
      throw new NotFoundException(`BusinessPartnerPortalBusinessPartnerLegalEntity not found`);
    }

    return businessPartnerLegalEntity;
  }
}
