/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository } from '@app/business-partner-portal/partner-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-partner-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerExtractionFieldByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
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
