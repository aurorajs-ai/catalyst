/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import {
  ToolsCustomFieldEntityDto,
  ToolsUpdateCustomFieldEntityByIdDto,
} from '@api/tools/custom-field-entity/index.js';
import { ToolsUpdateCustomFieldEntityByIdHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-entity')
@Controller('tools/custom-field-entity/update')
@Auth('tools.customFieldEntity.update')
export class ToolsUpdateCustomFieldEntityByIdController {
  constructor(private readonly handler: ToolsUpdateCustomFieldEntityByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsCustomFieldEntityDto,
  })
  async main(
    @Body() payload: ToolsUpdateCustomFieldEntityByIdDto,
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
