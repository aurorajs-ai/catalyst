/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalOperationType,
  BusinessPartnerPortalUpdateOperationTypeByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateOperationTypeByIdHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.operationType.update')
export class BusinessPartnerPortalUpdateOperationTypeByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateOperationTypeByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateOperationTypeById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateOperationTypeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalOperationType> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
