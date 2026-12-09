/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  ToolsFileStorageDto,
  ToolsUpdateFileStorageByIdDto,
} from '@api/tools/file-storage/index.js';
import { ToolsUpdateFileStorageByIdHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/update')
@Auth('tools.fileStorage.update')
export class ToolsUpdateFileStorageByIdController {
  constructor(private readonly handler: ToolsUpdateFileStorageByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update file-storage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsFileStorageDto,
  })
  async main(
    @Body() payload: ToolsUpdateFileStorageByIdDto,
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
