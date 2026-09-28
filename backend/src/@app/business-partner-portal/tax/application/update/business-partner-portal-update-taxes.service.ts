/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalUpdateTaxesInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxRepository } from '@app/business-partner-portal/tax/infrastructure/drizzle/business-partner-portal-drizzle-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateTaxesService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdateTaxesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
