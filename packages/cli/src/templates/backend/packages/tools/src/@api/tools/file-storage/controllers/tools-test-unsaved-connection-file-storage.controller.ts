/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsTestUnsavedConnectionFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsFileStorageConnectionTestResultDto } from '../dto/tools-file-storage-connection-test-result.dto.js';
import { ToolsTestUnsavedConnectionFileStorageDto } from '../dto/tools-test-unsaved-connection-file-storage.dto.js';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/test-unsaved-connection')
@Auth('tools.fileStorage.create', 'tools.fileStorage.update')
export class ToolsTestUnsavedConnectionFileStorageController {
  constructor(private readonly handler: ToolsTestUnsavedConnectionFileStorageHandler) {}

  @Post()
  @ApiOperation({ summary: 'test-unsaved-connection file-storage' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsFileStorageConnectionTestResultDto,
  })
  async main(
    @Body() payload: ToolsTestUnsavedConnectionFileStorageDto,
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
