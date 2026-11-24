/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerDto,
  BusinessPartnerPortalUpdateBusinessPartnerByIdDto,
} from '@api/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdHandler } from '@app/business-partner-portal/business-partner/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner')
@Controller('business-partner-portal/business-partner/update')
@Auth('businessPartnerPortal.businessPartner.update')
export class BusinessPartnerPortalUpdateBusinessPartnerByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateBusinessPartnerByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update business-partner by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalBusinessPartnerDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateBusinessPartnerByIdDto,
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
