/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityExtractionFieldByIdHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityExtractionField.get')
export class BusinessPartnerPortalFindLegalEntityExtractionFieldByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindLegalEntityExtractionFieldByIdHandler,
  ) {}

  @Query('businessPartnerPortalFindLegalEntityExtractionFieldById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
