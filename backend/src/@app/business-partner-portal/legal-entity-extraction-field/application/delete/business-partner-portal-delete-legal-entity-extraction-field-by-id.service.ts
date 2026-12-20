/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository } from '@app/business-partner-portal/legal-entity-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const legalEntityExtractionField = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!legalEntityExtractionField)
      throw new NotFoundException('BusinessPartnerPortalLegalEntityExtractionField not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
