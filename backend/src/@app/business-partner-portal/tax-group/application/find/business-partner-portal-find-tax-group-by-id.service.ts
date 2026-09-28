/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxGroupRepository } from '@app/business-partner-portal/tax-group/infrastructure/drizzle/business-partner-portal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindTaxGroupByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxGroupRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    const taxGroup = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return taxGroup;
  }
}
