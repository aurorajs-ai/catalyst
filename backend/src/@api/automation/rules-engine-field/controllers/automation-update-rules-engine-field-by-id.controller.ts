/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import {
  AutomationRulesEngineFieldDto,
  AutomationUpdateRulesEngineFieldByIdDto,
} from '@api/automation/rules-engine-field/index.js';
import { AutomationUpdateRulesEngineFieldByIdHandler } from '@app/automation/rules-engine-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-field')
@Controller('automation/rules-engine-field/update')
@Auth('automation.rulesEngineField.update')
export class AutomationUpdateRulesEngineFieldByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineFieldByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineFieldDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineFieldByIdDto,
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
