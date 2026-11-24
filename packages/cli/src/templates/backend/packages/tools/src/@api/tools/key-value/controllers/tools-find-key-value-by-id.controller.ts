/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { ToolsKeyValueDto } from '@api/tools/key-value/index.js';
import { ToolsFindKeyValueByIdHandler } from '@app/tools/key-value/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] key-value')
@Controller('tools/key-value/find')
@Auth('tools.keyValue.get')
export class ToolsFindKeyValueByIdController {
  constructor(private readonly handler: ToolsFindKeyValueByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find key-value by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsKeyValueDto,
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
