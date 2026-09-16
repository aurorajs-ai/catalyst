/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner';
import { IamAccount } from '@api/graphql';
import { BusinessPartnerPortalGetBusinessPartnersHandler } from '@app/business-partner-portal/business-partner';
import { Auth } from '@aurora/decorators';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner')
@Controller('business-partner-portal/business-partners/get')
@Auth('businessPartnerPortal.businessPartner.get')
export class BusinessPartnerPortalGetBusinessPartnersController {
  constructor(private readonly handler: BusinessPartnerPortalGetBusinessPartnersHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get business-partners according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalBusinessPartnerDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  // Hand-applied: the YAML stays `hasTenant: false` (reason beside that flag) — re-apply after regen.
  @TenantConstraint({
    accountIndex: 0,
    queryStatementIndex: 1,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    tenantRelations: [
      { relation: 'contacts', targetProperty: 'tenantId', isArray: false, nullable: false },
    ],
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(account, queryStatement, constraint, {
      timezone,
    });
  }
}
