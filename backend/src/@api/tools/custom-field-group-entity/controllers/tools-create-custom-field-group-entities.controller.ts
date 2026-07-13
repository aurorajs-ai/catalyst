/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import {
  ToolsCreateCustomFieldGroupEntityDto,
  ToolsCustomFieldGroupEntityDto,
} from '@api/tools/custom-field-group-entity';
import { ToolsCreateCustomFieldGroupEntitiesHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group-entity')
@Controller('tools/custom-field-group-entities/create')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldGroupEntitiesController {
  constructor(private readonly handler: ToolsCreateCustomFieldGroupEntitiesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-group-entities in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsCustomFieldGroupEntityDto],
  })
  @ApiBody({ type: [ToolsCreateCustomFieldGroupEntityDto] })
  async main(
    @Body() payload: ToolsCreateCustomFieldGroupEntityDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
