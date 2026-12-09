/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository } from '@app/business-partner-portal/legal-entity-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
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
