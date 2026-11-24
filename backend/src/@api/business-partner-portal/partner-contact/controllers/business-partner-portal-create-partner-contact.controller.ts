/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerContactDto,
  BusinessPartnerPortalPartnerContactDto,
} from '@api/business-partner-portal/partner-contact/index.js';
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerContactHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  TenantPolicy,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contact/create')
@Auth('businessPartnerPortal.partnerContact.create')
export class BusinessPartnerPortalCreatePartnerContactController {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerContactHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create partner-contact' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  @TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantId', isArray: false })
  async main(
    @Body() payload: BusinessPartnerPortalCreatePartnerContactDto,
    @CurrentAccount() account: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, account, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
