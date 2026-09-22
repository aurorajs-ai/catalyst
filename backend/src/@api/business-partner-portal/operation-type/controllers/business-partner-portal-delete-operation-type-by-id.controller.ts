/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationTypeDto } from '@api/business-partner-portal/operation-type/index.js';
import { BusinessPartnerPortalDeleteOperationTypeByIdHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] operation-type')
@Controller('business-partner-portal/operation-type/delete')
@Auth('businessPartnerPortal.operationType.delete')
export class BusinessPartnerPortalDeleteOperationTypeByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteOperationTypeByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete operation-type by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalOperationTypeDto,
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
