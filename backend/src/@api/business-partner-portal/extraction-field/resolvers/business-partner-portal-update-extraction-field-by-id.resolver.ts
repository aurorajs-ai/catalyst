/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionField,
  BusinessPartnerPortalUpdateExtractionFieldByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateExtractionFieldByIdHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionField.update')
export class BusinessPartnerPortalUpdateExtractionFieldByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateExtractionFieldByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateExtractionFieldById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateExtractionFieldByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalExtractionField> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
