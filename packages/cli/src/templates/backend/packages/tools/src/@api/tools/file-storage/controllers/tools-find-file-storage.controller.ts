/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorageDto } from '@api/tools/file-storage/index.js';
import { ToolsFindFileStorageHandler } from '@app/tools/file-storage/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] file-storage')
@Controller('tools/file-storage/find')
@Auth('tools.fileStorage.get')
export class ToolsFindFileStorageController {
  constructor(private readonly handler: ToolsFindFileStorageHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find file-storage according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsFileStorageDto,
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
