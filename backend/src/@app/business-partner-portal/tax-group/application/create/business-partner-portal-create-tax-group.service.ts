/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalCreateTaxGroupInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxGroupRepository } from '@app/business-partner-portal/tax-group/infrastructure/drizzle/business-partner-portal-drizzle-tax-group.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateTaxGroupService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxGroupRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateTaxGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
