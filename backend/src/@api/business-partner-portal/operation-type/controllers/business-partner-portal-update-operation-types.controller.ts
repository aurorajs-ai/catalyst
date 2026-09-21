/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalOperationTypeDto,
  BusinessPartnerPortalUpdateOperationTypesDto,
} from '@api/business-partner-portal/operation-type/index.js';
import { BusinessPartnerPortalUpdateOperationTypesHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] operation-type')
@Controller('business-partner-portal/operation-types/update')
@Auth('businessPartnerPortal.operationType.update')
export class BusinessPartnerPortalUpdateOperationTypesController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateOperationTypesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update operation-types' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalOperationTypeDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateOperationTypesDto,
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
