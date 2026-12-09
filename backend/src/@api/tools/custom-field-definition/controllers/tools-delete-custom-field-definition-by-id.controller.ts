/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinitionDto } from '@api/tools/custom-field-definition/index.js';
import { ToolsDeleteCustomFieldDefinitionByIdHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-definition')
@Controller('tools/custom-field-definition/delete')
@Auth('tools.customFieldDefinition.delete')
export class ToolsDeleteCustomFieldDefinitionByIdController {
  constructor(private readonly handler: ToolsDeleteCustomFieldDefinitionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete custom-field-definition by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsCustomFieldDefinitionDto,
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
