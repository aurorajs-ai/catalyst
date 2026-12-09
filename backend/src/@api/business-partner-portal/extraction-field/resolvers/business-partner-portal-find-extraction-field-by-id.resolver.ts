/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindExtractionFieldByIdHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionField.get')
export class BusinessPartnerPortalFindExtractionFieldByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindExtractionFieldByIdHandler) {}

  @Query('businessPartnerPortalFindExtractionFieldById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalExtractionField> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
