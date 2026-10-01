/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { AutomationRulesEngineActionDto } from '@api/automation/rules-engine-action/index.js';
import { AutomationDeleteRulesEngineActionByIdHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-action')
@Controller('automation/rules-engine-action/delete')
@Auth('automation.rulesEngineAction.delete')
export class AutomationDeleteRulesEngineActionByIdController {
  constructor(private readonly handler: AutomationDeleteRulesEngineActionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete rules-engine-action by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationRulesEngineActionDto,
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
