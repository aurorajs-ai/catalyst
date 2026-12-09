/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsCreateFileStorageDto, ToolsFileStorageDto } from '@api/tools/file-storage/index.js';
import { ToolsCreateFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/create')
@Auth('tools.fileStorage.create')
export class ToolsCreateFileStorageController {
  constructor(private readonly handler: ToolsCreateFileStorageHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create file-storage' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsFileStorageDto,
  })
  async main(
    @Body() payload: ToolsCreateFileStorageDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
