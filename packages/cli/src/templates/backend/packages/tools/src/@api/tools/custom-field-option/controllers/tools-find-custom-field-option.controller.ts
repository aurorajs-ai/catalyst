/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import { ToolsCustomFieldOptionDto } from '@api/tools/custom-field-option/index.js';
import { ToolsFindCustomFieldOptionHandler } from '@app/tools/custom-field-option/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-option')
@Controller('tools/custom-field-option/find')
@Auth('tools.customFieldOption.get')
export class ToolsFindCustomFieldOptionController {
  constructor(private readonly handler: ToolsFindCustomFieldOptionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find custom-field-option according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldOptionDto,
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
