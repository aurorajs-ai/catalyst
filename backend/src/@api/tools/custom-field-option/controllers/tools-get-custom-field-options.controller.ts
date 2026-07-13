/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOptionDto } from '@api/tools/custom-field-option';
import { ToolsGetCustomFieldOptionsHandler } from '@app/tools/custom-field-option';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-options/get')
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsGetCustomFieldOptionsController {
  constructor(private readonly handler: ToolsGetCustomFieldOptionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get custom-field-options according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsCustomFieldOptionDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
