/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition.aurora.yaml
 */
import { AutomationUpdateRulesEngineDefinitionByIdDto } from '@api/automation/rules-engine-definition/index.js';
import { AutomationReorderRulesEngineDefinitionHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition')
@Controller('automation/rules-engine-definition/reorder')
@Auth('automation.rulesEngineDefinition.update')
export class AutomationReorderRulesEngineDefinitionController {
  constructor(private readonly handler: AutomationReorderRulesEngineDefinitionHandler) {}

  @Post()
  @ApiOperation({ summary: 'reorder rules-engine-definition' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineDefinitionByIdDto,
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
