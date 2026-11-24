/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntity.update')
export class BusinessPartnerPortalUpdateLegalEntityByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateLegalEntityByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateLegalEntityById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
