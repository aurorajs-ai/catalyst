/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSourceDto } from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationDeleteSapPullSourcesHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-sources/delete')
@Auth('sapIntegration.sapPullSource.delete')
export class SapIntegrationDeleteSapPullSourcesController {
  constructor(private readonly handler: SapIntegrationDeleteSapPullSourcesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete sap-pull-sources in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [SapIntegrationSapPullSourceDto],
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
