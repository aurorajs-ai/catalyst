/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import {
  ToolsCreateCustomFieldOptionDto,
  ToolsCustomFieldOptionDto,
} from '@api/tools/custom-field-option';
import { ToolsCreateCustomFieldOptionHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-option/create')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldOptionController {
  constructor(private readonly handler: ToolsCreateCustomFieldOptionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-option' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldOptionDto,
  })
  async main(
    @Body() payload: ToolsCreateCustomFieldOptionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
