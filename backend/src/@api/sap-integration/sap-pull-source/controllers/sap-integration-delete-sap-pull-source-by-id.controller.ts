/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSourceDto } from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationDeleteSapPullSourceByIdHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-source/delete')
@Auth('sapIntegration.sapPullSource.delete')
export class SapIntegrationDeleteSapPullSourceByIdController {
  constructor(private readonly handler: SapIntegrationDeleteSapPullSourceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sap-pull-source by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: SapIntegrationSapPullSourceDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
