/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateField } from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionTemplateFieldByIdHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionTemplateField.get')
export class BusinessPartnerPortalFindExtractionTemplateFieldByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindExtractionTemplateFieldByIdHandler,
  ) {}

  @Query('businessPartnerPortalFindExtractionTemplateFieldById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalExtractionTemplateField> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
