/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsTestConnectionFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsFileStorageConnectionTestResultDto } from '../dto/tools-file-storage-connection-test-result.dto.js';
import { ToolsTestConnectionFileStorageDto } from '../dto/tools-test-connection-file-storage.dto.js';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/test-connection')
@Auth('tools.fileStorage.update')
export class ToolsTestConnectionFileStorageController {
  constructor(private readonly handler: ToolsTestConnectionFileStorageHandler) {}

  @Post()
  @ApiOperation({ summary: 'test-connection file-storage' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsFileStorageConnectionTestResultDto,
  })
  async main(
    @Body() payload: ToolsTestConnectionFileStorageDto,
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
