/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalPartnerContactDto } from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalDeletePartnerContactByIdHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contact/delete')
@Auth('businessPartnerPortal.partnerContact.delete')
export class BusinessPartnerPortalDeletePartnerContactByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeletePartnerContactByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete partner-contact by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: null,
    fieldSchema: BusinessPartnerPortalPartnerContactFieldSchema,
    allowedRelations: ['tenant', 'businessPartner', 'account'],
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(account, id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
