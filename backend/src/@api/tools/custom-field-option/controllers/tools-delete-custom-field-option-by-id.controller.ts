/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOptionDto } from '@api/tools/custom-field-option/index.js';
import { ToolsDeleteCustomFieldOptionByIdHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-option/delete')
@Auth('tools.customFieldOption.delete')
export class ToolsDeleteCustomFieldOptionByIdController {
  constructor(private readonly handler: ToolsDeleteCustomFieldOptionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete custom-field-option by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsCustomFieldOptionDto,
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
