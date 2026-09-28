/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxGroupByIdService } from '@app/business-partner-portal/tax-group/application/find/business-partner-portal-find-tax-group-by-id.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindTaxGroupByIdHandler {
  constructor(private readonly findByIdService: BusinessPartnerPortalFindTaxGroupByIdService) {}

  @Format(BusinessPartnerPortalTaxGroupFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    const taxGroup = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!taxGroup) {
      throw new NotFoundException(`BusinessPartnerPortalTaxGroup with id: ${id}, not found`);
    }

    return taxGroup;
  }
}
