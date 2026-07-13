/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import {
  ToolsCreateCustomFieldGroupEntityDto,
  ToolsCustomFieldGroupEntityDto,
} from '@api/tools/custom-field-group-entity';
import { ToolsCreateCustomFieldGroupEntityHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group-entity')
@Controller('tools/custom-field-group-entity/create')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldGroupEntityController {
  constructor(private readonly handler: ToolsCreateCustomFieldGroupEntityHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-group-entity' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldGroupEntityDto,
  })
  async main(
    @Body() payload: ToolsCreateCustomFieldGroupEntityDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
