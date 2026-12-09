/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import {
  AutomationRulesEngineOperatorDto,
  AutomationUpdateRulesEngineOperatorByIdDto,
} from '@api/automation/rules-engine-operator/index.js';
import { AutomationUpdateRulesEngineOperatorByIdHandler } from '@app/automation/rules-engine-operator/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-operator')
@Controller('automation/rules-engine-operator/update')
@Auth('automation.rulesEngineOperator.update')
export class AutomationUpdateRulesEngineOperatorByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineOperatorByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-operator by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineOperatorDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineOperatorByIdDto,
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
