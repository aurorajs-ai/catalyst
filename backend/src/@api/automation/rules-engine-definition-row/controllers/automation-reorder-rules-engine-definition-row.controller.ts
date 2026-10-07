/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition-row.aurora.yaml
 */
import { AutomationUpdateRulesEngineDefinitionRowByIdDto } from '@api/automation/rules-engine-definition-row/index.js';
import { AutomationReorderRulesEngineDefinitionRowHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-row')
@Controller('automation/rules-engine-definition-row/reorder')
@Auth('automation.rulesEngineDefinitionRow.update')
export class AutomationReorderRulesEngineDefinitionRowController {
  constructor(private readonly handler: AutomationReorderRulesEngineDefinitionRowHandler) {}

  @Post()
  @ApiOperation({ summary: 'reorder rules-engine-definition-row' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineDefinitionRowByIdDto,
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
