/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionTemplateField,
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateExtractionTemplateFieldByIdHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionTemplateField.update')
export class BusinessPartnerPortalUpdateExtractionTemplateFieldByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateExtractionTemplateFieldById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
