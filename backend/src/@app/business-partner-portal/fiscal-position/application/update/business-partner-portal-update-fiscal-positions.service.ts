/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalUpdateFiscalPositionsInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleFiscalPositionRepository } from '@app/business-partner-portal/fiscal-position/infrastructure/drizzle/business-partner-portal-drizzle-fiscal-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateFiscalPositionsService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleFiscalPositionRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdateFiscalPositionsInput,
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
