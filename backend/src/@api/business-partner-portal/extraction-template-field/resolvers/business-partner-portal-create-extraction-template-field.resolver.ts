/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateExtractionTemplateFieldInput,
  BusinessPartnerPortalExtractionTemplateField,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateExtractionTemplateFieldHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionTemplateField.create')
export class BusinessPartnerPortalCreateExtractionTemplateFieldResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateExtractionTemplateFieldHandler,
  ) {}

  @Mutation('businessPartnerPortalCreateExtractionTemplateField')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateExtractionTemplateFieldInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
