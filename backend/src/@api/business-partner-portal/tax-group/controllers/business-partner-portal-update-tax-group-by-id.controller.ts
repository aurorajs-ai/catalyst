/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxGroupDto,
  BusinessPartnerPortalUpdateTaxGroupByIdDto,
} from '@api/business-partner-portal/tax-group/index.js';
import { BusinessPartnerPortalUpdateTaxGroupByIdHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-group')
@Controller('business-partner-portal/tax-group/update')
@Auth('businessPartnerPortal.taxGroup.update')
export class BusinessPartnerPortalUpdateTaxGroupByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxGroupByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalTaxGroupDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateTaxGroupByIdDto,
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
