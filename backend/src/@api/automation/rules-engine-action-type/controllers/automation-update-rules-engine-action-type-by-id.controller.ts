/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import {
  AutomationRulesEngineActionTypeDto,
  AutomationUpdateRulesEngineActionTypeByIdDto,
} from '@api/automation/rules-engine-action-type/index.js';
import { AutomationUpdateRulesEngineActionTypeByIdHandler } from '@app/automation/rules-engine-action-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-action-type')
@Controller('automation/rules-engine-action-type/update')
@Auth('automation.rulesEngineActionType.update')
export class AutomationUpdateRulesEngineActionTypeByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineActionTypeByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-action-type by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineActionTypeDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineActionTypeByIdDto,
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
