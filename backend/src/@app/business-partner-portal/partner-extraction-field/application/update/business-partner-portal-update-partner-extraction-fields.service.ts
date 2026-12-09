/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerExtractionFieldsInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository } from '@app/business-partner-portal/partner-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-partner-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerExtractionFieldsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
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
