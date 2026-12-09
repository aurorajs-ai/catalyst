/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSourceDto } from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationGetSapPullSourcesHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-sources/get')
@Auth('sapIntegration.sapPullSource.get')
export class SapIntegrationGetSapPullSourcesController {
  constructor(private readonly handler: SapIntegrationGetSapPullSourcesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sap-pull-sources according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [SapIntegrationSapPullSourceDto],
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
