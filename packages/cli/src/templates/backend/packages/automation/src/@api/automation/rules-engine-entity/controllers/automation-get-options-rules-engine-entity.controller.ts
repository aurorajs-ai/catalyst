/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the body is AutomationGetOptionsRulesEngineEntityDto
 * and the operation returns the options (code and label) of one field or action parameter.
 */
import {
  AutomationGetOptionsRulesEngineEntityDto,
  AutomationRulesEngineOptionDto,
} from '@api/automation/rules-engine-entity/index.js';
import { AutomationGetOptionsRulesEngineEntityHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-entity')
@Controller('automation/rules-engine-entity/get-options')
@Auth('automation.rulesEngineEntity.get')
export class AutomationGetOptionsRulesEngineEntityController {
  constructor(private readonly handler: AutomationGetOptionsRulesEngineEntityHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-options rules-engine-entity' })
  @ApiOkResponse({
    description: 'The options of a field or of an action parameter, at most 50.',
    type: [AutomationRulesEngineOptionDto],
  })
  async main(
    @Body() payload: AutomationGetOptionsRulesEngineEntityDto,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
