/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerContactByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerContactRepository } from '@app/business-partner-portal/partner-contact/infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerContactByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePartnerContactRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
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
