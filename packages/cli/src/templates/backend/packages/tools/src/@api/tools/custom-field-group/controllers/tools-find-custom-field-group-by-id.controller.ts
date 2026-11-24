/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroupDto } from '@api/tools/custom-field-group/index.js';
import { ToolsFindCustomFieldGroupByIdHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group')
@Controller('tools/custom-field-group/find')
@Auth('tools.customFieldGroup.get')
export class ToolsFindCustomFieldGroupByIdController {
  constructor(private readonly handler: ToolsFindCustomFieldGroupByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find custom-field-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsCustomFieldGroupDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
