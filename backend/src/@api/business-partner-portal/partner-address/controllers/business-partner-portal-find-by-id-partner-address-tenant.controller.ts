/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalPartnerAddressDto } from '@api/business-partner-portal/partner-address/index.js';
import { BusinessPartnerPortalFindByIdPartnerAddressTenantHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-address')
@Controller('business-partner-portal/partner-address/tenant/find-by-id')
@Auth('businessPartnerPortal.partnerAddress.get')
export class BusinessPartnerPortalFindByIdPartnerAddressTenantController {
  constructor(private readonly handler: BusinessPartnerPortalFindByIdPartnerAddressTenantHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'find-by-id partner-address' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalPartnerAddressDto,
  })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
