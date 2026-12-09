/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  BusinessPartnerPortalPartnerContactDto,
  BusinessPartnerPortalUpdatePartnerContactByIdDto,
} from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdHandler } from '@app/business-partner-portal/partner-contact/index.js';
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
@Controller('business-partner-portal/partner-contact/update')
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-contact by id' })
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
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: null,
    fieldSchema: BusinessPartnerPortalPartnerContactFieldSchema,
    allowedRelations: ['tenant', 'businessPartner', 'account'],
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePartnerContactByIdDto,
    @CurrentAccount() account: IamAccount,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, account, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
