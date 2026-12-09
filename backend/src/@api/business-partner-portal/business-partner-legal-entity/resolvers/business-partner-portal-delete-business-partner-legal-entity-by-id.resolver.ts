/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.delete')
export class BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalDeleteBusinessPartnerLegalEntityById')
  async main(
    @Args('businessPartnerId') businessPartnerId: string,
    @Args('legalEntityId') legalEntityId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    return await this.handler.main(businessPartnerId, legalEntityId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
