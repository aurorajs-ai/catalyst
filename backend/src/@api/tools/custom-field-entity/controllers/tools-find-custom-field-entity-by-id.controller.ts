/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntityDto } from '@api/tools/custom-field-entity/index.js';
import { ToolsFindCustomFieldEntityByIdHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] custom-field-entity')
@Controller('tools/custom-field-entity/find')
@Auth('tools.customFieldEntity.get')
export class ToolsFindCustomFieldEntityByIdController {
  constructor(private readonly handler: ToolsFindCustomFieldEntityByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find custom-field-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsCustomFieldEntityDto,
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
