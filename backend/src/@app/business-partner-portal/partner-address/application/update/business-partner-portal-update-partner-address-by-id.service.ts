/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerAddressByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerAddressRepository } from '@app/business-partner-portal/partner-address/infrastructure/drizzle/business-partner-portal-drizzle-partner-address.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerAddressByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerAddressRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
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
