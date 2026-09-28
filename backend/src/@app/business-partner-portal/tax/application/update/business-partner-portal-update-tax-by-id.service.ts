/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalUpdateTaxByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxRepository } from '@app/business-partner-portal/tax/infrastructure/drizzle/business-partner-portal-drizzle-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateTaxByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdateTaxByIdInput,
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
