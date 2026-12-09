/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalCreatePartnerAddressInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerAddressRepository } from '@app/business-partner-portal/partner-address/infrastructure/drizzle/business-partner-portal-drizzle-partner-address.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreatePartnerAddressService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerAddressRepository) {}

  async main(
    payload: BusinessPartnerPortalCreatePartnerAddressInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
