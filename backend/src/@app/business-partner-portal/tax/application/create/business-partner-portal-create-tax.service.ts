/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalCreateTaxInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxRepository } from '@app/business-partner-portal/tax/infrastructure/drizzle/business-partner-portal-drizzle-tax.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateTaxService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateTaxInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
