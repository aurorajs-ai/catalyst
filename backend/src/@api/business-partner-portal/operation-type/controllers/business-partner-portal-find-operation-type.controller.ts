/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationTypeDto } from '@api/business-partner-portal/operation-type/index.js';
import { BusinessPartnerPortalFindOperationTypeHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] operation-type')
@Controller('business-partner-portal/operation-type/find')
@Auth('businessPartnerPortal.operationType.get')
export class BusinessPartnerPortalFindOperationTypeController {
  constructor(private readonly handler: BusinessPartnerPortalFindOperationTypeHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find operation-type according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalOperationTypeDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
