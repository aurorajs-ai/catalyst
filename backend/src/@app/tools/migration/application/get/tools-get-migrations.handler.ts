/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsMigration } from '@api/graphql';
import { ToolsGetMigrationsService } from '@app/tools/migration/application/get/tools-get-migrations.service';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetMigrationsHandler {
  constructor(private readonly getService: ToolsGetMigrationsService) {}

  @Format(ToolsMigrationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
