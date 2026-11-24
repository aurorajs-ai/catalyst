/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerExtractionFieldInput,
  BusinessPartnerPortalPartnerExtractionField,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerExtractionFieldHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerExtractionField.create')
export class BusinessPartnerPortalCreatePartnerExtractionFieldResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerExtractionFieldHandler) {}

  @Mutation('businessPartnerPortalCreatePartnerExtractionField')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePartnerExtractionFieldInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
