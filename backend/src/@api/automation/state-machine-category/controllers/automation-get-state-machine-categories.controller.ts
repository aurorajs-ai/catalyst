/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategoryDto } from '@api/automation/state-machine-category/index.js';
import { AutomationGetStateMachineCategoriesHandler } from '@app/automation/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-category')
@Controller('automation/state-machine-categories/get')
@Auth('automation.stateMachineCategory.get')
export class AutomationGetStateMachineCategoriesController {
  constructor(private readonly handler: AutomationGetStateMachineCategoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get state-machine-categories according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AutomationStateMachineCategoryDto],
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
