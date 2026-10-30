/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleBusinessPartnerRepository } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalCreateBusinessPartnerPayload } from '../business-partner-portal-business-partner.payload-types.js';

@Injectable()
export class BusinessPartnerPortalCreateBusinessPartnerService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleBusinessPartnerRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateBusinessPartnerPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
