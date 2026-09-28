/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalGetTaxGroupsService } from '@app/business-partner-portal/tax-group/application/get/business-partner-portal-get-tax-groups.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetTaxGroupsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetTaxGroupsService) {}

  @Format(BusinessPartnerPortalTaxGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
