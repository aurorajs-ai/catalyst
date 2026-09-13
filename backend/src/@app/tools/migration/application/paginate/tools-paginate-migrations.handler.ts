/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateMigrationsService } from '@app/tools/migration/application/paginate/tools-paginate-migrations.service';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateMigrationsHandler {
  constructor(private readonly paginateService: ToolsPaginateMigrationsService) {}

  @Format(ToolsMigrationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
