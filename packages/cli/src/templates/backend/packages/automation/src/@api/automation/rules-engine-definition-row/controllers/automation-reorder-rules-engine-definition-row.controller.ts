/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the body is
 * AutomationReorderRulesEngineDefinitionRowDto (the scaffold takes an update-by-id body).
 */
import { AutomationReorderRulesEngineDefinitionRowDto } from '@api/automation/rules-engine-definition-row/index.js';
import { AutomationReorderRulesEngineDefinitionRowHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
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
    description: 'The rows have been reordered and the entity renumbered.',
    type: Boolean,
  })
  async main(
    @Body() payload: AutomationReorderRulesEngineDefinitionRowDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
