/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { ToolsCustomFieldDefinitionDto } from '@api/tools/custom-field-definition/index.js';
import { ToolsGetCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-definition')
@Controller('tools/custom-field-definitions/get')
@Auth('tools.customFieldDefinition.get')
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
