/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsMinTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] table-view')
@Controller('tools/table-view/min')
@Auth('tools.tableView.get')
export class ToolsMinTableViewController {
  constructor(private readonly handler: ToolsMinTableViewHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Min a column of table-views according to query' })
  @ApiOkResponse({ description: 'The column minimum has been found successfully.', type: Number })
  @ApiQuery({ name: 'field', type: String })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('field') field: string,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
