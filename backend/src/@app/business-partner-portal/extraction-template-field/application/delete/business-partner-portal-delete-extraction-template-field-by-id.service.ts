/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository } from '@app/business-partner-portal/extraction-template-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-template-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionTemplateFieldByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const extractionTemplateField = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!extractionTemplateField)
      throw new NotFoundException('BusinessPartnerPortalExtractionTemplateField not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
