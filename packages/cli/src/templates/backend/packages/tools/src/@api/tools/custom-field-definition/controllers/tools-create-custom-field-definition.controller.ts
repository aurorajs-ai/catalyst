/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import {
  ToolsCreateCustomFieldDefinitionDto,
  ToolsCustomFieldDefinitionDto,
} from '@api/tools/custom-field-definition/index.js';
import { ToolsCreateCustomFieldDefinitionHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-definition')
@Controller('tools/custom-field-definition/create')
@Auth('tools.customFieldDefinition.create')
export class ToolsCreateCustomFieldDefinitionController {
  constructor(private readonly handler: ToolsCreateCustomFieldDefinitionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-definition' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldDefinitionDto,
  })
  async main(
    @Body() payload: ToolsCreateCustomFieldDefinitionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
