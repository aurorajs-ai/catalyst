/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTaxDto } from '@api/business-partner-portal/tax/index.js';
import { BusinessPartnerPortalDeleteTaxesHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax')
@Controller('business-partner-portal/taxes/delete')
@Auth('businessPartnerPortal.tax.delete')
export class BusinessPartnerPortalDeleteTaxesController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteTaxesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete taxes in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BusinessPartnerPortalTaxDto],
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
