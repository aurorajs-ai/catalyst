/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntityDto } from '@api/automation/rules-engine-entity/index.js';
import { AutomationFindRulesEngineEntityByIdHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-entity')
@Controller('automation/rules-engine-entity/find')
@Auth('automation.rulesEngineEntity.get')
export class AutomationFindRulesEngineEntityByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineEntityByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineEntityDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
