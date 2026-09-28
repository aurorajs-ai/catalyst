/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxDto,
  BusinessPartnerPortalUpdateTaxesDto,
} from '@api/business-partner-portal/tax/index.js';
import { BusinessPartnerPortalUpdateTaxesHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax')
@Controller('business-partner-portal/taxes/update')
@Auth('businessPartnerPortal.tax.update')
export class BusinessPartnerPortalUpdateTaxesController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update taxes' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalTaxDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateTaxesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
