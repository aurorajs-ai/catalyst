/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContactDto } from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalFindByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contact/tenant/find-by-id')
@Auth('businessPartnerPortal.partnerContact.get')
export class BusinessPartnerPortalFindByIdPartnerContactTenantController {
  constructor(private readonly handler: BusinessPartnerPortalFindByIdPartnerContactTenantHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'find-by-id partner-contact' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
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
