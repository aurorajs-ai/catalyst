/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import {
  ToolsCreateCustomFieldGroupDto,
  ToolsCustomFieldGroupDto,
} from '@api/tools/custom-field-group/index.js';
import { ToolsCreateCustomFieldGroupHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group')
@Controller('tools/custom-field-group/create')
@Auth('tools.customFieldGroup.create')
export class ToolsCreateCustomFieldGroupController {
  constructor(private readonly handler: ToolsCreateCustomFieldGroupHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-group' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldGroupDto,
  })
  async main(
    @Body() payload: ToolsCreateCustomFieldGroupDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
