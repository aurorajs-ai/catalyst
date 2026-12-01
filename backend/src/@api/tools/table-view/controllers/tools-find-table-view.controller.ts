/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableViewDto } from '@api/tools/table-view/index.js';
import { ToolsFindTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/find')
@Auth('tools.tableView.get')
export class ToolsFindTableViewController {
  constructor(private readonly handler: ToolsFindTableViewHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find table-view according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsTableViewDto,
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
