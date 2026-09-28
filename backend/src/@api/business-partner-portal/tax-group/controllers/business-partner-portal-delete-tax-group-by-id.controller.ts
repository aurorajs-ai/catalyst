/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroupDto } from '@api/business-partner-portal/tax-group/index.js';
import { BusinessPartnerPortalDeleteTaxGroupByIdHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-group')
@Controller('business-partner-portal/tax-group/delete')
@Auth('businessPartnerPortal.taxGroup.delete')
export class BusinessPartnerPortalDeleteTaxGroupByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteTaxGroupByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete tax-group by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalTaxGroupDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
