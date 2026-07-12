/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import {
  ToolsCustomFieldGroupDto,
  ToolsUpdateCustomFieldGroupByIdDto,
} from '@api/tools/custom-field-group';
import { ToolsUpdateCustomFieldGroupByIdHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group')
@Controller('tools/custom-field-group/update')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldGroupByIdController {
  constructor(private readonly handler: ToolsUpdateCustomFieldGroupByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsCustomFieldGroupDto,
  })
  async main(
    @Body() payload: ToolsUpdateCustomFieldGroupByIdDto,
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
