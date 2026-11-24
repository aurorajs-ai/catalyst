/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigrationDto } from '@api/tools/migration/index.js';
import { ToolsDeleteMigrationsHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] migration')
@Controller('tools/migrations/delete')
@Auth('tools.migration.delete')
export class ToolsDeleteMigrationsController {
  constructor(private readonly handler: ToolsDeleteMigrationsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete migrations in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ToolsMigrationDto],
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
