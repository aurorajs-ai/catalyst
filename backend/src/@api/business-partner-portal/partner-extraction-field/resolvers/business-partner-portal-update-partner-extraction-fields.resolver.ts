/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalPartnerExtractionField,
  BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerExtractionField.update')
export class BusinessPartnerPortalUpdatePartnerExtractionFieldsResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePartnerExtractionFieldsHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePartnerExtractionFields')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerExtractionField[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
