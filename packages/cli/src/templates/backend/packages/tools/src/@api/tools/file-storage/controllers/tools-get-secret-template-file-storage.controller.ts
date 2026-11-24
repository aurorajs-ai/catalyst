/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsGetSecretTemplateFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Controller, Get, HttpCode, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ToolsFileStorageSecretTemplateDto } from '../dto/tools-file-storage-secret-template.dto.js';
import { ToolsGetSecretTemplateFileStorageQueryDto } from '../dto/tools-get-secret-template-file-storage.dto.js';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/get-secret-template')
@Auth('tools.fileStorage.get')
export class ToolsGetSecretTemplateFileStorageController {
  constructor(private readonly handler: ToolsGetSecretTemplateFileStorageHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-secret-template file-storage' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsFileStorageSecretTemplateDto,
  })
  async main(@Query() query: ToolsGetSecretTemplateFileStorageQueryDto) {
    return await this.handler.main(query.provider);
  }
}
