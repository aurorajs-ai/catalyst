/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository } from '@app/business-partner-portal/legal-entity-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityExtractionFieldService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    const legalEntityExtractionField = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return legalEntityExtractionField;
  }
}
