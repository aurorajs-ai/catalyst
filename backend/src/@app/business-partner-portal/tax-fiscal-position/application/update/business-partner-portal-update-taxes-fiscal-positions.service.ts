/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxFiscalPositionRepository } from '@app/business-partner-portal/tax-fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-tax-fiscal-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateTaxesFiscalPositionsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleTaxFiscalPositionRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateTaxesFiscalPositionsInput,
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
