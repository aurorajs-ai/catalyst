/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.create')
export class BusinessPartnerPortalCreateBusinessPartnerLegalEntityResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateBusinessPartnerLegalEntityHandler,
  ) {}

  @Mutation('businessPartnerPortalCreateBusinessPartnerLegalEntity')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
