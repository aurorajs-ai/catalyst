/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategoryDto } from '@api/tools/state-machine-category/index.js';
import { ToolsFindStateMachineCategoryHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-category')
@Controller('tools/state-machine-category/find')
@Auth('tools.stateMachineCategory.get')
export class ToolsFindStateMachineCategoryController {
  constructor(private readonly handler: ToolsFindStateMachineCategoryHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-category according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsStateMachineCategoryDto,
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
