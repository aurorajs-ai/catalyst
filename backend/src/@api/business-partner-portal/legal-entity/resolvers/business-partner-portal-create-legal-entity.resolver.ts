/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalLegalEntity,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntity.create')
export class BusinessPartnerPortalCreateLegalEntityResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateLegalEntityHandler) {}

  @Mutation('businessPartnerPortalCreateLegalEntity')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateLegalEntityInput,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
