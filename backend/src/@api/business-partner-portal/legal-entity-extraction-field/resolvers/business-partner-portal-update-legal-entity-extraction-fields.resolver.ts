/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityExtractionField,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityExtractionField.update')
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldsResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateLegalEntityExtractionFields')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
