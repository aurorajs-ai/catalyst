/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalPartnerContactDto } from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalGetPartnerContactsHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
