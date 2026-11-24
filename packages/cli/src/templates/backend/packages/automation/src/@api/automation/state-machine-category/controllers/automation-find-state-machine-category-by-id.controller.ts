/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategoryDto } from '@api/automation/state-machine-category/index.js';
import { AutomationFindStateMachineCategoryByIdHandler } from '@app/automation/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-category')
@Controller('automation/state-machine-category/find')
@Auth('automation.stateMachineCategory.get')
export class AutomationFindStateMachineCategoryByIdController {
  constructor(private readonly handler: AutomationFindStateMachineCategoryByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-category by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationStateMachineCategoryDto,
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
