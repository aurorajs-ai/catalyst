/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalArchivingStatus } from '@api/graphql.js';
import { BusinessPartnerPortalGetArchivingStatusLegalEntityHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntity.get')
export class BusinessPartnerPortalGetArchivingStatusLegalEntityResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalGetArchivingStatusLegalEntityHandler,
  ) {}

  @Query('businessPartnerPortalGetArchivingStatusLegalEntity')
  async main(): Promise<BusinessPartnerPortalArchivingStatus> {
    return await this.handler.main();
  }
}
