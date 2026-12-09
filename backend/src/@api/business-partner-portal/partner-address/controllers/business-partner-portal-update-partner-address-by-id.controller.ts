/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  BusinessPartnerPortalPartnerAddressDto,
  BusinessPartnerPortalUpdatePartnerAddressByIdDto,
} from '@api/business-partner-portal/partner-address/index.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-address')
@Controller('business-partner-portal/partner-address/update')
@Auth('businessPartnerPortal.partnerAddress.update')
export class BusinessPartnerPortalUpdatePartnerAddressByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerAddressByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-address by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerAddressDto,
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
