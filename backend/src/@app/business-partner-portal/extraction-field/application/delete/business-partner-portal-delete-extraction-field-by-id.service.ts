/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/extraction-field.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleExtractionFieldRepository } from '@app/business-partner-portal/extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionFieldByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleExtractionFieldRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const extractionField = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(extractionField.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
