/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsFindTableViewByIdHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/find')
@Auth('tools.tableView.get')
export class ToolsFindTableViewByIdController {
  constructor(private readonly handler: ToolsFindTableViewByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find table-view by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsTableViewDto,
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
