/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleFiscalPositionRepository } from '@app/business-partner-portal/fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteFiscalPositionsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleFiscalPositionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const fiscalPositions = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (fiscalPositions.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
