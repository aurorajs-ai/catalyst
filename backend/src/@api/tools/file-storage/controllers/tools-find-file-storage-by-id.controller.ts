/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageDto } from '@api/tools/file-storage/index.js';
import { ToolsFindFileStorageByIdHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/find')
@Auth('tools.fileStorage.get')
export class ToolsFindFileStorageByIdController {
  constructor(private readonly handler: ToolsFindFileStorageByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find file-storage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsFileStorageDto,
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
