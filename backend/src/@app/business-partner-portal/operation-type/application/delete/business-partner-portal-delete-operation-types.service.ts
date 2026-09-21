/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleOperationTypeRepository } from '@app/business-partner-portal/operation-type/infrastructure/drizzle/business-partner-portal-drizzle-operation-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteOperationTypesService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleOperationTypeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const operationTypes = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (operationTypes.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
