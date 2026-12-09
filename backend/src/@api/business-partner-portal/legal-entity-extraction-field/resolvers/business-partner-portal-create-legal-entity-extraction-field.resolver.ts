/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
  BusinessPartnerPortalLegalEntityExtractionField,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityExtractionFieldHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityExtractionField.create')
export class BusinessPartnerPortalCreateLegalEntityExtractionFieldResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateLegalEntityExtractionFieldHandler,
  ) {}

  @Mutation('businessPartnerPortalCreateLegalEntityExtractionField')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
