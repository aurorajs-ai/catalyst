/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionTemplateField.get')
export class BusinessPartnerPortalGetExtractionTemplateFieldsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetExtractionTemplateFieldsHandler) {}

  @Query('businessPartnerPortalGetExtractionTemplateFields')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalExtractionTemplateField[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
