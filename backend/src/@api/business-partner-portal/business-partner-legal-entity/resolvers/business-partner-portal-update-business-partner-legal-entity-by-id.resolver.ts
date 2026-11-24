/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.update')
export class BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateBusinessPartnerLegalEntityById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
