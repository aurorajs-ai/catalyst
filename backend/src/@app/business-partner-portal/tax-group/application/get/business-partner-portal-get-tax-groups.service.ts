/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxGroupRepository } from '@app/business-partner-portal/tax-group/infrastructure/drizzle/business-partner-portal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetTaxGroupsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxGroupRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
