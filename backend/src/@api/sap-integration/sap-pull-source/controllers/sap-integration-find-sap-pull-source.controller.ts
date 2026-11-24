/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSourceDto } from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationFindSapPullSourceHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-source/find')
@Auth('sapIntegration.sapPullSource.get')
export class SapIntegrationFindSapPullSourceController {
  constructor(private readonly handler: SapIntegrationFindSapPullSourceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-pull-source according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapPullSourceDto,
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
