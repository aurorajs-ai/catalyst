/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalPaginatePartnerContactsHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  CurrentAccount,
  Pagination,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contacts/paginate')
@Auth('businessPartnerPortal.partnerContact.get')
export class BusinessPartnerPortalPaginatePartnerContactsController {
  constructor(private readonly handler: BusinessPartnerPortalPaginatePartnerContactsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate partner-contacts' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: 1,
    fieldSchema: BusinessPartnerPortalPartnerContactFieldSchema,
    allowedRelations: ['tenant', 'businessPartner', 'account'],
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
