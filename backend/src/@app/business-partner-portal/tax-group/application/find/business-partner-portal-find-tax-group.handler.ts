/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxGroupService } from '@app/business-partner-portal/tax-group/application/find/business-partner-portal-find-tax-group.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindTaxGroupHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindTaxGroupService) {}

  @Format(BusinessPartnerPortalTaxGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    const taxGroup = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!taxGroup) {
      throw new NotFoundException(`BusinessPartnerPortalTaxGroup not found`);
    }

    return taxGroup;
  }
}
