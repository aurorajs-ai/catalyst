/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOptionDto } from '@api/tools/custom-field-option';
import { ToolsFindCustomFieldOptionByIdHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-option/find')
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsFindCustomFieldOptionByIdController {
  constructor(private readonly handler: ToolsFindCustomFieldOptionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find custom-field-option by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsCustomFieldOptionDto,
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
