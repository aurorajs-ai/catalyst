/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository } from '@app/business-partner-portal/partner-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-partner-extraction-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePartnerExtractionFieldByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const partnerExtractionField = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(partnerExtractionField.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
