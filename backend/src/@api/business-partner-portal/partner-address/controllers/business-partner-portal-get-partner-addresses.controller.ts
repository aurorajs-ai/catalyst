/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalPartnerAddressDto } from '@api/business-partner-portal/partner-address/index.js';
import { BusinessPartnerPortalGetPartnerAddressesHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-address')
@Controller('business-partner-portal/partner-addresses/get')
@Auth('businessPartnerPortal.partnerAddress.get')
export class BusinessPartnerPortalGetPartnerAddressesController {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerAddressesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get partner-addresses according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalPartnerAddressDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
