/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerAddressByIdDto } from '@api/business-partner-portal/partner-address/index.js';
import { BusinessPartnerPortalDeleteByIdPartnerAddressTenantHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-address')
@Controller('business-partner-portal/partner-address/tenant/delete-by-id')
@Auth('businessPartnerPortal.partnerAddress.update')
export class BusinessPartnerPortalDeleteByIdPartnerAddressTenantController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteByIdPartnerAddressTenantHandler,
  ) {}

  @Delete()
  @ApiOperation({ summary: 'delete-by-id partner-address' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePartnerAddressByIdDto,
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
