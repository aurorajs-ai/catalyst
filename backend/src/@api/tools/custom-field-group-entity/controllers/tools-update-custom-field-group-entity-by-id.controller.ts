/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import {
  ToolsCustomFieldGroupEntityDto,
  ToolsUpdateCustomFieldGroupEntityByIdDto,
} from '@api/tools/custom-field-group-entity';
import { ToolsUpdateCustomFieldGroupEntityByIdHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group-entity')
@Controller('tools/custom-field-group-entity/update')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldGroupEntityByIdController {
  constructor(private readonly handler: ToolsUpdateCustomFieldGroupEntityByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-group-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsCustomFieldGroupEntityDto,
  })
  async main(
    @Body() payload: ToolsUpdateCustomFieldGroupEntityByIdDto,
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
