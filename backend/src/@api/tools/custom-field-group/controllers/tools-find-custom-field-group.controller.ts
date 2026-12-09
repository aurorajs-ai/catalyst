/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { ToolsCustomFieldGroupDto } from '@api/tools/custom-field-group/index.js';
import { ToolsFindCustomFieldGroupHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group')
@Controller('tools/custom-field-group/find')
@Auth('tools.customFieldGroup.get')
export class ToolsFindCustomFieldGroupController {
  constructor(private readonly handler: ToolsFindCustomFieldGroupHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find custom-field-group according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsCustomFieldGroupDto,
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
