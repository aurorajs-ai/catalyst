/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/paginate/business-partner-portal-paginate-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateLegalEntityExtractionFieldsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateLegalEntityExtractionFieldsService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
