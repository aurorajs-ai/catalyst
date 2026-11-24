/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository } from '@app/business-partner-portal/legal-entity-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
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
