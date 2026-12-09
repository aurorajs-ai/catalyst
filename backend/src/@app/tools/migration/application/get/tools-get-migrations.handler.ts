/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsGetMigrationsService } from '@app/tools/migration/application/get/tools-get-migrations.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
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
