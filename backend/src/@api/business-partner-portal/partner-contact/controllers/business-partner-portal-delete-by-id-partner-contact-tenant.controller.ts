/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePartnerContactByIdDto } from '@api/business-partner-portal/partner-contact';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePartnerContactByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
