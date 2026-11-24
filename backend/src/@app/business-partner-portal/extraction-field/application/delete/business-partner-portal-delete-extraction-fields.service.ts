/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalDrizzleExtractionFieldRepository } from '@app/business-partner-portal/extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteExtractionFieldsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleExtractionFieldRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const extractionFields = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (extractionFields.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
