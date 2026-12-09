import { ToolsCreateTableViewInput } from '@api/graphql.js';
import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Upserts the default view in ONE statement. The caller restricts the conflict update through
 * `handlerMeta.repositoryOptions.conflictUpdateFields`, so an existing row keeps its columns.
 */
@Injectable()
export class ToolsSetActiveTableViewService {
  constructor(private readonly repository: ToolsDrizzleTableViewRepository) {}

  async main(view: ToolsCreateTableViewInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.upsert(view, { upsertOptions: handlerMeta?.repositoryOptions });
  }
}
