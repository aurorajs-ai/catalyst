/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import {
  ToolsStateMachineCategoryDto,
  ToolsUpdateStateMachineCategoryByIdDto,
} from '@api/tools/state-machine-category/index.js';
import { ToolsUpdateStateMachineCategoryByIdHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-category')
@Controller('tools/state-machine-category/update')
@Auth('tools.stateMachineCategory.update')
export class ToolsUpdateStateMachineCategoryByIdController {
  constructor(private readonly handler: ToolsUpdateStateMachineCategoryByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-category by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsStateMachineCategoryDto,
  })
  async main(
    @Body() payload: ToolsUpdateStateMachineCategoryByIdDto,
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
