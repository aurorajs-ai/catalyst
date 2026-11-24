/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import {
  ToolsCreateCustomFieldEntityDto,
  ToolsCustomFieldEntityDto,
} from '@api/tools/custom-field-entity/index.js';
import { ToolsCreateCustomFieldEntityHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-entity')
@Controller('tools/custom-field-entity/create')
@Auth('tools.customFieldEntity.create')
export class ToolsCreateCustomFieldEntityController {
  constructor(private readonly handler: ToolsCreateCustomFieldEntityHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-entity' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldEntityDto,
  })
  async main(
    @Body() payload: ToolsCreateCustomFieldEntityDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
