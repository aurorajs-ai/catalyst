/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntityDto } from '@api/tools/custom-field-entity/index.js';
import { ToolsDeleteCustomFieldEntityByIdHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-entity')
@Controller('tools/custom-field-entity/delete')
@Auth('tools.customFieldEntity.delete')
export class ToolsDeleteCustomFieldEntityByIdController {
  constructor(private readonly handler: ToolsDeleteCustomFieldEntityByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete custom-field-entity by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsCustomFieldEntityDto,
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
