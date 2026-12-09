/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  BusinessPartnerPortalPartnerContactDto,
  BusinessPartnerPortalUpdatePartnerContactsDto,
} from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  TenantPolicy,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contacts/update')
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactsController {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-contacts' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  @TenantPolicy({
    payloadIndex: 0,
    accountIndex: 1,
    targetProperty: 'tenantId',
    isArray: false,
    requireProperty: false,
  })
  @TenantConstraint({
    accountIndex: 1,
    constraintIndex: 3,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: 2,
    fieldSchema: BusinessPartnerPortalPartnerContactFieldSchema,
    allowedRelations: ['tenant', 'businessPartner', 'account'],
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdatePartnerContactsDto,
    @CurrentAccount() account: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, account, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
