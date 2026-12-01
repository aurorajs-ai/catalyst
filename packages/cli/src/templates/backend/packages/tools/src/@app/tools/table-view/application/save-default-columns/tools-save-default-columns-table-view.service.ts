import { ToolsCreateTableViewInput } from '@api/graphql.js';
import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Creates or replaces a default view in ONE statement (`INSERT ... ON CONFLICT (id) DO UPDATE`).
 * A find-then-insert would race, and the table has no partial unique index to catch a duplicate:
 * the deterministic id is what makes two concurrent saves converge on one row.
 */
@Injectable()
export class ToolsSaveDefaultColumnsTableViewService {
  constructor(private readonly repository: ToolsDrizzleTableViewRepository) {}

  async main(view: ToolsCreateTableViewInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.upsert(view, { upsertOptions: handlerMeta?.repositoryOptions });
  }
}
