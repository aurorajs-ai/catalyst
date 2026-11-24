/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityExtractionField,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityExtractionField.update')
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateLegalEntityExtractionFieldById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
