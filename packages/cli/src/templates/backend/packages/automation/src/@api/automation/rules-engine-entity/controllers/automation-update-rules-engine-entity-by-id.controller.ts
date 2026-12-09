/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import {
  AutomationRulesEngineEntityDto,
  AutomationUpdateRulesEngineEntityByIdDto,
} from '@api/automation/rules-engine-entity/index.js';
import { AutomationUpdateRulesEngineEntityByIdHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-entity')
@Controller('automation/rules-engine-entity/update')
@Auth('automation.rulesEngineEntity.update')
export class AutomationUpdateRulesEngineEntityByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineEntityByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineEntityDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineEntityByIdDto,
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
