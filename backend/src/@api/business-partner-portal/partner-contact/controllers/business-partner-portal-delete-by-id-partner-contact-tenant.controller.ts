/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePartnerContactByIdDto } from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact/index.js';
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
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contact/tenant/delete-by-id')
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalDeleteByIdPartnerContactTenantController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler,
  ) {}

  @Delete()
  @ApiOperation({ summary: 'delete-by-id partner-contact' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  @TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantId', isArray: false })
  @TenantConstraint({
    accountIndex: 1,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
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
