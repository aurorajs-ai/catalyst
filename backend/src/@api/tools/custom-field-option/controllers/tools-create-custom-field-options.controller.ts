/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import {
  ToolsCreateCustomFieldOptionDto,
  ToolsCustomFieldOptionDto,
} from '@api/tools/custom-field-option';
import { ToolsCreateCustomFieldOptionsHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-options/create')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldOptionsController {
  constructor(private readonly handler: ToolsCreateCustomFieldOptionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-options in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsCustomFieldOptionDto],
  })
  @ApiBody({ type: [ToolsCreateCustomFieldOptionDto] })
  async main(
    @Body() payload: ToolsCreateCustomFieldOptionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
