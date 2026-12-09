/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageDto } from '@api/tools/file-storage/index.js';
import { ToolsGetFileStoragesHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storages/get')
@Auth('tools.fileStorage.get')
export class ToolsGetFileStoragesController {
  constructor(private readonly handler: ToolsGetFileStoragesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get file-storages according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsFileStorageDto],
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
