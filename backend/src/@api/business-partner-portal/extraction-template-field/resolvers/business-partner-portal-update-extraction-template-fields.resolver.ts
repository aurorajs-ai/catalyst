/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionTemplateField,
  BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionTemplateField.update')
export class BusinessPartnerPortalUpdateExtractionTemplateFieldsResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateExtractionTemplateFieldsHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateExtractionTemplateFields')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalExtractionTemplateField[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
