/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigrationDto } from '@api/tools/migration/index.js';
import { ToolsDeleteMigrationByIdHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migration/delete')
@Auth('tools.migration.delete')
export class ToolsDeleteMigrationByIdController {
  constructor(private readonly handler: ToolsDeleteMigrationByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete migration by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
