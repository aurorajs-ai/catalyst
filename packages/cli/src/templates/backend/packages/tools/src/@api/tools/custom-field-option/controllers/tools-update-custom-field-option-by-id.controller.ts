/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import {
  ToolsCustomFieldOptionDto,
  ToolsUpdateCustomFieldOptionByIdDto,
} from '@api/tools/custom-field-option/index.js';
import { ToolsUpdateCustomFieldOptionByIdHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-option/update')
@Auth('tools.customFieldOption.update')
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
