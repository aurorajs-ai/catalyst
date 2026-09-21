/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalOperationTypeDto,
  BusinessPartnerPortalUpdateOperationTypeByIdDto,
} from '@api/business-partner-portal/operation-type/index.js';
import { BusinessPartnerPortalUpdateOperationTypeByIdHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] operation-type')
@Controller('business-partner-portal/operation-type/update')
@Auth('businessPartnerPortal.operationType.update')
export class BusinessPartnerPortalUpdateOperationTypeByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateOperationTypeByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update operation-type by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalOperationTypeDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateOperationTypeByIdDto,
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
