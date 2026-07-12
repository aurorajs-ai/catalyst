/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntityDto } from '@api/tools/custom-field-group-entity';
import { ToolsDeleteCustomFieldGroupEntityByIdHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group-entity')
@Controller('tools/custom-field-group-entity/delete')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsDeleteCustomFieldGroupEntityByIdController {
  constructor(private readonly handler: ToolsDeleteCustomFieldGroupEntityByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete custom-field-group-entity by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsCustomFieldGroupEntityDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
