/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSourceDto,
  SapIntegrationUpdateSapPullSourcesDto,
} from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationUpdateSapPullSourcesHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-sources/update')
@Auth('sapIntegration.sapPullSource.update')
export class SapIntegrationUpdateSapPullSourcesController {
  constructor(private readonly handler: SapIntegrationUpdateSapPullSourcesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-pull-sources' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapPullSourceDto,
  })
  async main(
    @Body('payload') payload: SapIntegrationUpdateSapPullSourcesDto,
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
