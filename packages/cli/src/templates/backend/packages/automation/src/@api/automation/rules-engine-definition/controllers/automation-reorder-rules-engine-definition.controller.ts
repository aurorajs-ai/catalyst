/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the body is AutomationReorderRulesEngineDefinitionDto
 * (the scaffold takes an update-by-id body).
 */
import { AutomationReorderRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
import { AutomationReorderRulesEngineDefinitionHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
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
    description: 'The definitions have been reordered and the entity renumbered.',
    type: Boolean,
  })
  async main(
    @Body() payload: AutomationReorderRulesEngineDefinitionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
