/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldDefinitionDto } from '@api/tools/custom-field-definition';
import { ToolsDeleteCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-definition')
@Controller('tools/custom-field-definitions/delete')
@Auth('customField.manage') // manually maintained, re-apply after regen (design.md D6 - write ops require customField.manage)
export class ToolsDeleteCustomFieldDefinitionsController {
  constructor(private readonly handler: ToolsDeleteCustomFieldDefinitionsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete custom-field-definitions in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ToolsCustomFieldDefinitionDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
