/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: @Auth is `automation.rulesEngineDefinition.update`,
 * not the generated `.delete`, so deleting stays a structure operation (design D10).
 */
import { AutomationRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
import { AutomationDeleteRulesEngineDefinitionByIdHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition')
@Controller('automation/rules-engine-definition/delete')
@Auth('automation.rulesEngineDefinition.update')
export class AutomationDeleteRulesEngineDefinitionByIdController {
  constructor(private readonly handler: AutomationDeleteRulesEngineDefinitionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete rules-engine-definition by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationRulesEngineDefinitionDto,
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
