/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { AutomationRulesEngineConditionDto } from '@api/automation/rules-engine-condition/index.js';
import { AutomationDeleteRulesEngineConditionByIdHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-condition')
@Controller('automation/rules-engine-condition/delete')
@Auth('automation.rulesEngineCondition.delete')
export class AutomationDeleteRulesEngineConditionByIdController {
  constructor(private readonly handler: AutomationDeleteRulesEngineConditionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete rules-engine-condition by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationRulesEngineConditionDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
