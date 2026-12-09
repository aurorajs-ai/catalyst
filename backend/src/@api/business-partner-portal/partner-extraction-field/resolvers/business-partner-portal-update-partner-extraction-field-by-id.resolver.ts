/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalPartnerExtractionField,
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePartnerExtractionFieldByIdHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerExtractionField.update')
export class BusinessPartnerPortalUpdatePartnerExtractionFieldByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePartnerExtractionFieldById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
