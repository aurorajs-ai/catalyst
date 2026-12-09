/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigrationDto } from '@api/tools/migration/index.js';
import { ToolsFindMigrationByIdHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migration/find')
@Auth('tools.migration.get')
export class ToolsFindMigrationByIdController {
  constructor(private readonly handler: ToolsFindMigrationByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find migration by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsMigrationDto,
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
