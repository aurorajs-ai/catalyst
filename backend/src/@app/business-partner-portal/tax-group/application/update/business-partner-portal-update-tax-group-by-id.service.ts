/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalUpdateTaxGroupByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxGroupRepository } from '@app/business-partner-portal/tax-group/infrastructure/drizzle/business-partner-portal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateTaxGroupByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxGroupRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdateTaxGroupByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
