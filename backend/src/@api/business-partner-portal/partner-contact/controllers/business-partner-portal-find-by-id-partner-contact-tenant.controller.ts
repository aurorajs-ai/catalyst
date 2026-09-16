/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContactDto } from '@api/business-partner-portal/partner-contact';
import { IamAccount } from '@api/graphql';
import { BusinessPartnerPortalFindByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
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
  // `queryStatementIndex` and `tenantRelations` are hand-added — the generator emits neither yet,
  // so a regen drops them and with them the scoping of the `businessPartner` edge. Re-apply.
  // Despite the name, this endpoint takes a query statement at index 1, not an `id`.
  @TenantConstraint({
    accountIndex: 0,
    queryStatementIndex: 1,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    tenantRelations: [
      { relation: 'businessPartner', targetProperty: 'tenantId', isArray: false, nullable: false },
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
