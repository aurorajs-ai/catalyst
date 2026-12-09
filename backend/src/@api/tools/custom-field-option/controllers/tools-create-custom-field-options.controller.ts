/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import {
  ToolsCreateCustomFieldOptionDto,
  ToolsCustomFieldOptionDto,
} from '@api/tools/custom-field-option/index.js';
import { ToolsCreateCustomFieldOptionsHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-options/create')
@Auth('tools.customFieldOption.create')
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
