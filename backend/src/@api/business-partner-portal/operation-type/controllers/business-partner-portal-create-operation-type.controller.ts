/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateOperationTypeDto,
  BusinessPartnerPortalOperationTypeDto,
} from '@api/business-partner-portal/operation-type/index.js';
import { BusinessPartnerPortalCreateOperationTypeHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] operation-type')
@Controller('business-partner-portal/operation-type/create')
@Auth('businessPartnerPortal.operationType.create')
export class BusinessPartnerPortalCreateOperationTypeController {
  constructor(private readonly handler: BusinessPartnerPortalCreateOperationTypeHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create operation-type' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalOperationTypeDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateOperationTypeDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
