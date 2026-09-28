/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalCreateFiscalPositionInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleFiscalPositionRepository } from '@app/business-partner-portal/fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateFiscalPositionService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleFiscalPositionRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateFiscalPositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
