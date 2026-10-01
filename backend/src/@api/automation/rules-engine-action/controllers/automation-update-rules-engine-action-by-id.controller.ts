/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationRulesEngineActionDto,
  AutomationUpdateRulesEngineActionByIdDto,
} from '@api/automation/rules-engine-action/index.js';
import { AutomationUpdateRulesEngineActionByIdHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-action')
@Controller('automation/rules-engine-action/update')
@Auth('automation.rulesEngineAction.update')
export class AutomationUpdateRulesEngineActionByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineActionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-action by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineActionDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineActionByIdDto,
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
