/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleLegalEntityRepository } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalCreateLegalEntityPayload } from '../business-partner-portal-legal-entity.payload-types.js';

@Injectable()
export class BusinessPartnerPortalCreateLegalEntityService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleLegalEntityRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateLegalEntityPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
