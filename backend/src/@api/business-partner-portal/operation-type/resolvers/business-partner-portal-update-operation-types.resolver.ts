/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalOperationType,
  BusinessPartnerPortalUpdateOperationTypesInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateOperationTypesHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.operationType.update')
export class BusinessPartnerPortalUpdateOperationTypesResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateOperationTypesHandler) {}

  @Mutation('businessPartnerPortalUpdateOperationTypes')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateOperationTypesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalOperationType[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
