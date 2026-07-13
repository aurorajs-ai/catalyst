/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldDefinitionDto } from '@api/tools/custom-field-definition';
import { ToolsGetCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-definition')
@Controller('tools/custom-field-definitions/get')
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsGetCustomFieldDefinitionsController {
  constructor(private readonly handler: ToolsGetCustomFieldDefinitionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get custom-field-definitions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsCustomFieldDefinitionDto],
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
