/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategoryDto } from '@api/tools/state-machine-category/index.js';
import { ToolsFindStateMachineCategoryByIdHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-category')
@Controller('tools/state-machine-category/find')
@Auth('tools.stateMachineCategory.get')
export class ToolsFindStateMachineCategoryByIdController {
  constructor(private readonly handler: ToolsFindStateMachineCategoryByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-category by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsStateMachineCategoryDto,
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
