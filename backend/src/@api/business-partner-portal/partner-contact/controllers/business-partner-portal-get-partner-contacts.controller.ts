/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContactDto } from '@api/business-partner-portal/partner-contact';
import { IamAccount } from '@api/graphql';
import { BusinessPartnerPortalGetPartnerContactsHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contacts/get')
@Auth('businessPartnerPortal.partnerContact.get')
export class BusinessPartnerPortalGetPartnerContactsController {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerContactsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get partner-contacts according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalPartnerContactDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  // `queryStatementIndex` and `tenantRelations` are hand-added — the generator emits neither yet,
  // so a regen drops them and with them the scoping of the `businessPartner` edge. Re-apply.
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
