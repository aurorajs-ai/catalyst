/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxGroupDto,
  BusinessPartnerPortalUpdateTaxGroupsDto,
} from '@api/business-partner-portal/tax-group/index.js';
import { BusinessPartnerPortalUpdateTaxGroupsHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-group')
@Controller('business-partner-portal/tax-groups/update')
@Auth('businessPartnerPortal.taxGroup.update')
export class BusinessPartnerPortalUpdateTaxGroupsController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxGroupsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax-groups' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalTaxGroupDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateTaxGroupsDto,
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
