/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroupDto } from '@api/business-partner-portal/tax-group/index.js';
import { BusinessPartnerPortalDeleteTaxGroupsHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-group')
@Controller('business-partner-portal/tax-groups/delete')
@Auth('businessPartnerPortal.taxGroup.delete')
export class BusinessPartnerPortalDeleteTaxGroupsController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteTaxGroupsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete tax-groups in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BusinessPartnerPortalTaxGroupDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
