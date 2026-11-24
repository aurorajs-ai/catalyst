/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSourceDto,
  SapIntegrationUpdateSapPullSourceByIdDto,
} from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationUpdateSapPullSourceByIdHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-source/update')
@Auth('sapIntegration.sapPullSource.update')
export class SapIntegrationUpdateSapPullSourceByIdController {
  constructor(private readonly handler: SapIntegrationUpdateSapPullSourceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-pull-source by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapPullSourceDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapPullSourceByIdDto,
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
