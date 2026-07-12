/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import {
  ToolsCreateCustomFieldGroupDto,
  ToolsCustomFieldGroupDto,
} from '@api/tools/custom-field-group';
import { ToolsCreateCustomFieldGroupsHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group')
@Controller('tools/custom-field-groups/create')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsCreateCustomFieldGroupsController {
  constructor(private readonly handler: ToolsCreateCustomFieldGroupsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-groups in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsCustomFieldGroupDto],
  })
  @ApiBody({ type: [ToolsCreateCustomFieldGroupDto] })
  async main(
    @Body() payload: ToolsCreateCustomFieldGroupDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
