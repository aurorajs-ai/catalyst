/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalCreateOperationTypeInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleOperationTypeRepository } from '@app/business-partner-portal/operation-type/infrastructure/drizzle/business-partner-portal-drizzle-operation-type.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateOperationTypeService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleOperationTypeRepository) {}

  async main(
    payload: BusinessPartnerPortalCreateOperationTypeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
