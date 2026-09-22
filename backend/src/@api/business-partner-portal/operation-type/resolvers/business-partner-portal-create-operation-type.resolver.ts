/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateOperationTypeInput,
  BusinessPartnerPortalOperationType,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateOperationTypeHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.operationType.create')
export class BusinessPartnerPortalCreateOperationTypeResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateOperationTypeHandler) {}

  @Mutation('businessPartnerPortalCreateOperationType')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateOperationTypeInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalOperationType> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
