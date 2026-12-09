/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateExtractionTemplateFieldsService } from '@app/business-partner-portal/extraction-template-field/application/paginate/business-partner-portal-paginate-extraction-template-fields.service.js';
import { BusinessPartnerPortalExtractionTemplateFieldFieldSchema } from '@app/business-partner-portal/extraction-template-field/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateExtractionTemplateFieldsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateExtractionTemplateFieldsService,
  ) {}

  @Format(BusinessPartnerPortalExtractionTemplateFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
