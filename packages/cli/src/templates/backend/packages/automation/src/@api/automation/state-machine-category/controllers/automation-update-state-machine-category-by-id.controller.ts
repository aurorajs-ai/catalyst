/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import {
  AutomationStateMachineCategoryDto,
  AutomationUpdateStateMachineCategoryByIdDto,
} from '@api/automation/state-machine-category/index.js';
import { AutomationUpdateStateMachineCategoryByIdHandler } from '@app/automation/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-category')
@Controller('automation/state-machine-category/update')
@Auth('automation.stateMachineCategory.update')
export class AutomationUpdateStateMachineCategoryByIdController {
  constructor(private readonly handler: AutomationUpdateStateMachineCategoryByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-category by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationStateMachineCategoryDto,
  })
  async main(
    @Body() payload: AutomationUpdateStateMachineCategoryByIdDto,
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
