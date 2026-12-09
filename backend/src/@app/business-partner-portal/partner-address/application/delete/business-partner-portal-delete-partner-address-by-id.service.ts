/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalDrizzlePartnerAddressRepository } from '@app/business-partner-portal/partner-address/infrastructure/drizzle/business-partner-portal-drizzle-partner-address.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePartnerAddressByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerAddressRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const partnerAddress = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(partnerAddress.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
