/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalUpdateOperationTypeByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleOperationTypeRepository } from '@app/business-partner-portal/operation-type/infrastructure/drizzle/business-partner-portal-drizzle-operation-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateOperationTypeByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleOperationTypeRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdateOperationTypeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
