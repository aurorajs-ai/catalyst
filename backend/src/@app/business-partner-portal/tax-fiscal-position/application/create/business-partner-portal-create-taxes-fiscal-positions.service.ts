/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalCreateTaxFiscalPositionInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleTaxFiscalPositionRepository } from '@app/business-partner-portal/tax-fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-tax-fiscal-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateTaxesFiscalPositionsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleTaxFiscalPositionRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateTaxFiscalPositionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
