/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxDto,
  BusinessPartnerPortalUpdateTaxByIdDto,
} from '@api/business-partner-portal/tax/index.js';
import { BusinessPartnerPortalUpdateTaxByIdHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax')
@Controller('business-partner-portal/tax/update')
@Auth('businessPartnerPortal.tax.update')
export class BusinessPartnerPortalUpdateTaxByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalTaxDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateTaxByIdDto,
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
