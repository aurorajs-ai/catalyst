/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import {
  AutomationRulesEngineConditionDto,
  AutomationUpdateRulesEngineConditionByIdDto,
} from '@api/automation/rules-engine-condition/index.js';
import { AutomationUpdateRulesEngineConditionByIdHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-condition')
@Controller('automation/rules-engine-condition/update')
@Auth('automation.rulesEngineCondition.update')
export class AutomationUpdateRulesEngineConditionByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineConditionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-condition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineConditionDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineConditionByIdDto,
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
