/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSourceDto } from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationFindSapPullSourceByIdHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-source/find')
@Auth('sapIntegration.sapPullSource.get')
export class SapIntegrationFindSapPullSourceByIdController {
  constructor(private readonly handler: SapIntegrationFindSapPullSourceByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-pull-source by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: SapIntegrationSapPullSourceDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
