/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntity.delete')
export class BusinessPartnerPortalDeleteLegalEntityByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalDeleteLegalEntityByIdHandler) {}

  @Mutation('businessPartnerPortalDeleteLegalEntityById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
