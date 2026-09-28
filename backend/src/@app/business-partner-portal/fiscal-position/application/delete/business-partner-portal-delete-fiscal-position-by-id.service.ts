/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleFiscalPositionRepository } from '@app/business-partner-portal/fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteFiscalPositionByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleFiscalPositionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const fiscalPosition = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(fiscalPosition.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
