/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import {
  ToolsCreateCustomFieldEntityDto,
  ToolsCustomFieldEntityDto,
} from '@api/tools/custom-field-entity/index.js';
import { ToolsCreateCustomFieldEntitiesHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-entity')
@Controller('tools/custom-field-entities/create')
@Auth('tools.customFieldEntity.create')
export class ToolsCreateCustomFieldEntitiesController {
  constructor(private readonly handler: ToolsCreateCustomFieldEntitiesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-entities in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsCustomFieldEntityDto],
  })
  @ApiBody({ type: [ToolsCreateCustomFieldEntityDto] })
  async main(
    @Body() payload: ToolsCreateCustomFieldEntityDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
