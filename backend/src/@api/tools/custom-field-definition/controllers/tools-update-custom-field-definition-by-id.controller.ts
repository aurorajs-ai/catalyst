/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import {
  ToolsCustomFieldDefinitionDto,
  ToolsUpdateCustomFieldDefinitionByIdDto,
} from '@api/tools/custom-field-definition';
import { ToolsUpdateCustomFieldDefinitionByIdHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-definition')
@Controller('tools/custom-field-definition/update')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldDefinitionByIdController {
  constructor(private readonly handler: ToolsUpdateCustomFieldDefinitionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-definition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsCustomFieldDefinitionDto,
  })
  async main(
    @Body() payload: ToolsUpdateCustomFieldDefinitionByIdDto,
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
