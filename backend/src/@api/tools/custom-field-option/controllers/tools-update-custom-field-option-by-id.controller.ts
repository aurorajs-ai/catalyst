/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import {
  ToolsCustomFieldOptionDto,
  ToolsUpdateCustomFieldOptionByIdDto,
} from '@api/tools/custom-field-option';
import { ToolsUpdateCustomFieldOptionByIdHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-option/update')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsUpdateCustomFieldOptionByIdController {
  constructor(private readonly handler: ToolsUpdateCustomFieldOptionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-option by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsCustomFieldOptionDto,
  })
  async main(
    @Body() payload: ToolsUpdateCustomFieldOptionByIdDto,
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
