/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntityDto } from '@api/tools/custom-field-group-entity';
import { ToolsGetCustomFieldGroupEntitiesHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-group-entity')
@Controller('tools/custom-field-group-entities/get')
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsGetCustomFieldGroupEntitiesController {
  constructor(private readonly handler: ToolsGetCustomFieldGroupEntitiesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get custom-field-group-entities according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsCustomFieldGroupEntityDto],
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
